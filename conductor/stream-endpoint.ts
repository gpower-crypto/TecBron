/**
 * SSE Streaming Endpoint
 *
 * Provides Server-Sent Events (SSE) streaming for real-time progress updates.
 * Frontend can connect using the EventSource API for live updates during generation.
 *
 * Events emitted:
 * - start: Generation started (includes pipeline type)
 * - progress: Status messages during generation
 * - plan: Build plan (for full pipeline)
 * - file: File generated notification
 * - complete: Generation finished
 * - abort: Generation aborted by user
 * - error: Generation failed
 */

import { Router } from "express";
import { ConductorAPI, APIGenerateResponse, BuildPlan } from "./api.js";
import { logger, Logger } from "./utils/logger.js";
import { optionalAuth } from "./auth/middleware.js";
import { requireCredits, deductCredit } from "./payment/middleware.js";
import { supabase } from "./auth/supabase.js";
import { Octokit } from "@octokit/rest";
import { decrypt } from "./utils/encryption.js";
import { GenerationCostTracker } from "./utils/cost-tracker.js";
import { deductUsageCost, checkSufficientBalance } from "./payment/usage-billing.js";

export interface SSEEvent {
    type: "start" | "progress" | "plan" | "file" | "complete" | "error" | "abort";
    message?: string;
    data?: any;
}

/**
 * Create Express router with SSE streaming endpoint
 */
export function createStreamRouter(): Router {
    const router = Router();

    /**
     * GET /generate/stream
     *
     * Query params:
     * - prompt: Text prompt for generation
     * - sessionId: Session ID for conversation memory
     * - figmaFileKey: (optional) Figma file key for full pipeline
     * - forcePipeline: (optional) Force "quick" or "full" pipeline
     */
    router.get("/generate/stream", optionalAuth, async (req, res) => {
        // Set SSE headers
        // Note: do NOT set Connection: keep-alive — it is forbidden in HTTP/2 (RFC 7540 §8.1.2.2)
        // and causes ERR_HTTP2_PROTOCOL_ERROR on Railway/nginx proxies.
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering

        // Parse query parameters
        const prompt = req.query.prompt as string;
        const sessionId = req.query.sessionId as string;
        const figmaFileKey = req.query.figmaFileKey as string;
        const forcePipeline = req.query.forcePipeline as "quick" | "full" | undefined;

        // Validate input
        if (!prompt && !figmaFileKey) {
            sendEvent(res, {
                type: "error",
                message: "Either 'prompt' or 'figmaFileKey' query parameter is required"
            });
            res.end();
            return;
        }

        logger.info(` SSE Stream started: sessionId=${sessionId}, prompt="${prompt?.substring(0, 50)}..."`);

        // Create session-specific logger to capture full agent journey
        const isUUID = /^[0-9a-f-]{36}$/i.test(sessionId ?? '');
        let projectIdForLogging: string | undefined;
        if (req.user && isUUID) {
            const { data: project } = await supabase
                .from('projects')
                .select('id')
                .eq('id', sessionId)
                .eq('user_id', req.user.id)
                .single();
            projectIdForLogging = project?.id ?? undefined;
        }

        const sessionLogger = new Logger("conductor", sessionId, projectIdForLogging);
        sessionLogger.info(` Session started: ${prompt?.substring(0, 100) || figmaFileKey}`);

        // Abort controller — fires only when the CLIENT closes the SSE connection prematurely.
        // IMPORTANT: use res.on('close') NOT req.on('close').
        // req.on('close') fires when the POST request BODY finishes being read (within ~5ms of the
        // request arriving), which is NOT a client disconnect. res.on('close') fires only when the
        // response stream is destroyed before the server calls res.end() — i.e., a real disconnect.
        const backendAbort = new AbortController();
        let serverEnded = false;
        res.on("close", () => {
            if (!serverEnded) {
                logger.info(` SSE Stream closed (client disconnect): sessionId=${sessionId}`);
                sessionLogger.info(` Client disconnected`);
                backendAbort.abort();
            }
        });

        // Keepalive: send SSE comment every 20s to prevent Railway/nginx idle-timeout
        // from killing long-running generation streams (75-90s+).
        const keepaliveInterval = setInterval(() => {
            if (!res.writableEnded) res.write(': keepalive\n\n');
        }, 20_000);
        res.on("close", () => clearInterval(keepaliveInterval));

        const api = new ConductorAPI();

        try {
            await api.generate({
                prompt,
                figmaFileKey,
                forcePipeline,
                sessionId,
                signal: backendAbort.signal,
                logger: sessionLogger, // Pass session logger

                onStart: (data) => {
                    if (!res.writableEnded) sendEvent(res, { type: "start", data });
                },

                onProgress: (message) => {
                    if (!res.writableEnded) sendEvent(res, { type: "progress", message });
                },

                onPlanReady: (plan: BuildPlan) => {
                    if (!res.writableEnded) sendEvent(res, { type: "plan", data: plan });
                },

                onFileGenerated: (file) => {
                    if (!res.writableEnded) sendEvent(res, {
                        type: "file",
                        data: {
                            path: file.path,
                            content: file.content,
                            hidden: isInfrastructureFile(file.path)
                        }
                    });
                },

                onComplete: async (result) => {
                    if (!res.writableEnded) {
                        serverEnded = true;

                        // Flush logs to database before completing
                        await sessionLogger.cleanup();

                        sendEvent(res, {
                            type: "complete",
                            data: {
                                success: result.success,
                                pipeline: result.pipeline,
                                outputDir: result.outputDir,
                                duration: result.duration,
                                filesCreated: result.metadata.filesCreated,
                                flows: result.metadata.flows,
                                sandpackFiles: result.metadata.sandpackFiles,
                                chatResponse: result.metadata.chatResponse,
                                journey: result.metadata.journey
                            }
                        });
                        res.end();
                    }
                },

                onError: async (error) => {
                    if (!res.writableEnded) {
                        serverEnded = true;

                        // Flush logs to database before error completion
                        await sessionLogger.cleanup();

                        sendEvent(res, {
                            type: "error",
                            message: error.message
                        });
                        res.end();
                    }
                }
            });

        } catch (error: any) {
            if (!res.writableEnded) {
                serverEnded = true;

                // Send 'abort' event for user cancellation, 'error' for real errors
                if (error.name === "AbortError") {
                    sendEvent(res, {
                        type: "abort",
                        message: "Generation stopped by user"
                    });
                } else {
                    sendEvent(res, {
                        type: "error",
                        message: error.message
                    });
                }
                res.end();
            }
        } finally {
            if (!serverEnded) {
                await sessionLogger.cleanup().catch(() => {});
            }
        }
    });

    /**
     * POST /generate/stream
     *
     * Same as GET but accepts body parameters for complex requests.
     * Uses optionalAuth so logged-in users get auto-commit to GitHub on completion.
     */
    router.post("/generate/stream", optionalAuth, requireCredits, async (req, res) => {
        // Set SSE headers — no Connection: keep-alive (forbidden in HTTP/2)
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no");

        const { prompt, sessionId, figmaFileKey, figmaFrameIds, forcePipeline, userRequirements } = req.body;

        if (!prompt && !figmaFileKey) {
            sendEvent(res, {
                type: "error",
                message: "Either 'prompt' or 'figmaFileKey' is required"
            });
            res.end();
            return;
        }

        logger.info(` SSE Stream (POST) started: sessionId=${sessionId}`);

        // Create session-specific logger to capture full agent journey
        // Pass sessionId as projectId for database persistence (logged-in users only)
        const sessionLogger = new Logger("conductor", sessionId);
        sessionLogger.info(` Session started (POST): ${prompt || figmaFileKey}`);

        // Resolve the user's Figma OAuth token so the full pipeline can ingest
        // any Figma file on-demand without requiring a manual CLI pre-step.
        let figmaToken: string | undefined;
        if (figmaFileKey && req.user) {
            try {
                const { data } = await supabase
                    .from("profiles")
                    .select("figma_token")
                    .eq("id", req.user.id)
                    .single();
                figmaToken = data?.figma_token ?? undefined;
            } catch {
                // Non-fatal — will throw error if no OAuth token during generation
            }
        }

        // Same fix as GET handler: use res.on('close') not req.on('close').
        const backendAbort = new AbortController();
        let serverEnded = false;
        res.on("close", () => {
            if (!serverEnded) {
                logger.info(` SSE Stream (POST) closed (client disconnect): sessionId=${sessionId}`);
                backendAbort.abort();
            }
        });

        // Keepalive: send SSE comment every 20s to prevent Railway/nginx idle-timeout
        const keepaliveInterval = setInterval(() => {
            if (!res.writableEnded) res.write(': keepalive\n\n');
        }, 20_000);
        res.on("close", () => clearInterval(keepaliveInterval));

        const api = new ConductorAPI();

        // 💰 Initialize cost tracker for usage-based billing
        const costTracker = new GenerationCostTracker();

        // Capture the completion result so we can auto-push to GitHub after the pipeline finishes.
        // onComplete is called synchronously inside api.generate(), so capturedResult is set
        // before the await resolves.
        let capturedResult: any = null;

        try {
            await api.generate({
                prompt,
                figmaFileKey,
                figmaFrameIds,
                figmaToken,
                forcePipeline,
                sessionId,
                userRequirements,
                signal: backendAbort.signal,
                logger: sessionLogger, // Pass session logger
                costTracker, // Pass cost tracker for billing

                onStart: (data) => {
                    if (!res.writableEnded) sendEvent(res, { type: "start", data });
                },

                onProgress: (message) => {
                    if (!res.writableEnded) sendEvent(res, { type: "progress", message });
                },

                onPlanReady: (plan: BuildPlan) => {
                    if (!res.writableEnded) sendEvent(res, { type: "plan", data: plan });
                },

                onFileGenerated: (file) => {
                    if (!res.writableEnded) sendEvent(res, {
                        type: "file",
                        data: {
                            path: file.path,
                            content: file.content,
                            hidden: isInfrastructureFile(file.path)
                        }
                    });
                },

                onComplete: (result) => {
                    // Capture for post-processing — don't send the complete event yet.
                    capturedResult = result;
                },

                onError: async (error) => {
                    if (!res.writableEnded) {
                        serverEnded = true;

                        // Flush logs to database before error completion
                        await sessionLogger.cleanup();

                        sendEvent(res, {
                            type: "error",
                            message: error.message
                        });
                        res.end();
                    }
                }
            });

            // api.generate() has resolved — onComplete was called synchronously inside it.
            if (capturedResult && !res.writableEnded) {
                let repoUrl: string | undefined;

                // Auto-push to GitHub if:
                // 1. The generation succeeded and produced files
                // 2. The user is logged in (optionalAuth set req.user)
                // 3. sessionId is a valid UUID (project id)
                // 4. The project has auto_sync_github enabled (user opted in)
                const isUUID = /^[0-9a-f-]{36}$/.test(sessionId ?? '');
                const sandpackFiles = capturedResult.metadata?.sandpackFiles;

                if (
                    capturedResult.success &&
                    sandpackFiles &&
                    Object.keys(sandpackFiles).length > 0 &&
                    req.user &&
                    isUUID
                ) {
                    // Check if auto-sync is enabled for this project
                    const { data: project } = await supabase
                        .from('projects')
                        .select('auto_sync_github')
                        .eq('id', sessionId)
                        .single();

                    if (project?.auto_sync_github) {
                        try {
                            if (!res.writableEnded) {
                                sendEvent(res, { type: "progress", message: "🔄 Auto-syncing to GitHub..." });
                            }
                            repoUrl = await autoPushToGitHub({
                                userId: req.user.id,
                                projectId: sessionId,
                                sandpackFiles,
                                prompt: prompt ?? ''
                            });
                        } catch (pushErr: any) {
                            // Non-fatal — log and continue without blocking the complete event
                            logger.info(`GitHub auto-push skipped: ${pushErr.message}`);
                        }
                    } else {
                        logger.info(`GitHub auto-push skipped: auto_sync_github not enabled for project ${sessionId}`);
                    }
                }

                serverEnded = true;
                if (!res.writableEnded) {
                    // Flush logs to database before completing
                    await sessionLogger.cleanup();

                    // 💰 Deduct usage cost from user balance (new usage-based billing)
                    let billingInfo: any = null;
                    // Only bill for actual code generation (quick/full), NOT for chat
                    if (req.user && capturedResult.success && capturedResult.pipeline !== 'chat') {
                        try {
                            const generationType = figmaFileKey ? 'figma' : 'quick';
                            const frameCount = figmaFrameIds?.length || 1;
                            const apiCost = costTracker.getTotalApiCost();

                            const billing = await deductUsageCost(req.user.id, apiCost, {
                                generationType,
                                framesProcessed: frameCount,
                                projectId: sessionId,
                                costBreakdown: costTracker.getBreakdown(),
                                prompt: prompt // Pass prompt for error fix detection
                            });

                            billingInfo = {
                                charged: billing.chargedAmount,
                                balance: billing.remainingBalance,
                                unlimited: billing.unlimited
                            };

                            logger.info(` Billed $${billing.chargedAmount.toFixed(2)} | Balance: $${billing.remainingBalance.toFixed(2)}`);
                        } catch (billingError: any) {
                            logger.error(`Billing error (non-fatal): ${billingError.message}`);
                            // Non-fatal - generation succeeded, just log billing failure
                        }
                    }

                    // 💾 Backend-side save of sandpack_files to Supabase.
                    // The frontend also saves, but doing it here ensures the snapshot
                    // exists for workspace restore even if the frontend save fails or
                    // the user closes the tab before the complete event is processed.
                    // Note: sandpackFiles is already declared above (line ~352) — reuse it.
                    if (req.user && isUUID && sandpackFiles && Object.keys(sandpackFiles).length > 0) {
                        try {
                            // Find the latest generation row for this project (created by frontend on start)
                            const { data: latestGen } = await supabase
                                .from('generations')
                                .select('id')
                                .eq('project_id', sessionId)
                                .order('created_at', { ascending: false })
                                .limit(1)
                                .single();

                            if (latestGen?.id) {
                                await supabase
                                    .from('generations')
                                    .update({
                                        sandpack_files: sandpackFiles,
                                        status: 'complete',
                                        duration_ms: capturedResult.duration,
                                        files_created: capturedResult.metadata.filesCreated ?? []
                                    })
                                    .eq('id', latestGen.id);
                            }
                        } catch (saveErr: any) {
                            // Non-fatal — frontend will also attempt save
                            logger.error(`Backend sandpack save failed (non-fatal): ${saveErr.message}`);
                        }
                    }

                    sendEvent(res, {
                        type: "complete",
                        data: {
                            success: capturedResult.success,
                            pipeline: capturedResult.pipeline,
                            outputDir: capturedResult.outputDir,
                            duration: capturedResult.duration,
                            filesCreated: capturedResult.metadata.filesCreated,
                            flows: capturedResult.metadata.flows,
                            sandpackFiles: capturedResult.metadata.sandpackFiles,
                            chatResponse: capturedResult.metadata.chatResponse,
                            journey: capturedResult.metadata.journey,
                            repoUrl,
                            billing: billingInfo
                        }
                    });

                    res.end();
                }
            }

        } catch (error: any) {
            if (!res.writableEnded) {
                serverEnded = true;

                // Send 'abort' event for user cancellation, 'error' for real errors
                if (error.name === "AbortError") {
                    sendEvent(res, {
                        type: "abort",
                        message: "Generation stopped by user"
                    });
                } else {
                    sendEvent(res, {
                        type: "error",
                        message: error.message
                    });
                }
                res.end();
            }
        } finally {
            if (!serverEnded) {
                await sessionLogger.cleanup().catch(() => {});
            }
        }
    });

    /**
     * GET /sessions/:sessionId/clear
     *
     * Clear conversation memory for a session
     */
    router.delete("/sessions/:sessionId", async (req, res) => {
        const { sessionId } = req.params;

        // Import EngineAgent to access session management
        const { EngineAgent } = await import("../engine/agent.js");
        const agent = new EngineAgent("");
        await agent.clearSession(sessionId);
        await agent.close();

        res.json({ success: true, message: `Session ${sessionId} cleared` });
    });

    /**
     * GET /sessions
     *
     * List all active sessions
     */
    router.get("/sessions", async (req, res) => {
        const { EngineAgent } = await import("../engine/agent.js");
        const agent = new EngineAgent("");
        const sessions = agent.getActiveSessions();
        await agent.close();

        res.json({ sessions });
    });

    return router;
}

/**
 * Auto-push generated sandpackFiles to the user's GitHub repo.
 * Creates the repo if it doesn't exist, force-pushes on subsequent calls.
 * Returns the repo URL on success, throws on failure.
 */
async function autoPushToGitHub({
    userId,
    projectId,
    sandpackFiles,
    prompt
}: {
    userId: string;
    projectId: string;
    sandpackFiles: Record<string, { code: string }>;
    prompt: string;
}): Promise<string> {
    // 1. Get user's GitHub token + username
    const { data: profile } = await supabase
        .from('profiles')
        .select('github_token, github_username')
        .eq('id', userId)
        .single();

    if (!profile?.github_token || !profile?.github_username) {
        throw new Error('GitHub not connected');
    }

    // Decrypt token
    const githubToken = decrypt(profile.github_token);

    // 2. Get project name
    const { data: project } = await supabase
        .from('projects')
        .select('name')
        .eq('id', projectId)
        .single();

    if (!project?.name) {
        throw new Error('Project not found');
    }

    const octokit = new Octokit({ auth: githubToken });
    const owner = profile.github_username;
    const repo = project.name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 100);
    const branch = 'main';

    // 3. Create repo if it doesn't exist
    try {
        await octokit.repos.get({ owner, repo });
    } catch {
        await octokit.repos.createForAuthenticatedUser({
            name: repo,
            description: 'Generated by Universal Conductor',
            auto_init: true,
            private: false
        });
        await new Promise(r => setTimeout(r, 1500));
    }

    // 4. Get HEAD SHA + base tree SHA
    const { data: refData } = await octokit.git.getRef({ owner, repo, ref: `heads/${branch}` });
    const baseSha = refData.object.sha;
    const { data: baseCommit } = await octokit.git.getCommit({ owner, repo, commit_sha: baseSha });
    const baseTreeSha = baseCommit.tree.sha;

    // 5. Create blobs for all files
    const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];
    for (const [filePath, { code }] of Object.entries(sandpackFiles)) {
        const cleanPath = filePath.replace(/^\//, '');
        const { data: blob } = await octokit.git.createBlob({
            owner, repo,
            content: Buffer.from(code).toString('base64'),
            encoding: 'base64'
        });
        treeItems.push({ path: cleanPath, mode: '100644', type: 'blob', sha: blob.sha });
    }

    // 6. Create tree → commit → update ref
    const { data: newTree } = await octokit.git.createTree({ owner, repo, base_tree: baseTreeSha, tree: treeItems });

    const commitMsg = prompt.length > 0
        ? `feat: ${prompt.slice(0, 72)}\n\nGenerated by Universal Conductor`
        : `feat: update generated code\n\nGenerated by Universal Conductor`;

    const { data: newCommit } = await octokit.git.createCommit({
        owner, repo,
        message: commitMsg,
        tree: newTree.sha,
        parents: [baseSha]
    });

    await octokit.git.updateRef({ owner, repo, ref: `heads/${branch}`, sha: newCommit.sha, force: true });

    const repoUrl = `https://github.com/${owner}/${repo}`;

    // 7. Store repo URL in projects table
    await supabase
        .from('projects')
        .update({ github_repo: repoUrl, github_last_sync: new Date().toISOString() })
        .eq('id', projectId);

    return repoUrl;
}

/**
 * Returns true for files that should update sandpackFiles state but NOT appear
 * in the "Editing files" list shown to the user.
 * Covers: shadcn ui components, lib utilities, config files, type declaration files.
 */
function isInfrastructureFile(filePath: string): boolean {
    const p = filePath.replace(/\\/g, '/');
    return (
        p.includes('/components/ui/') ||
        p.includes('/lib/') ||
        p.endsWith('vite-env.d.ts') ||
        p.endsWith('vite.config.ts') ||
        p.endsWith('tsconfig.json') ||
        p.endsWith('postcss.config.js') ||
        p.endsWith('tailwind.config.js') ||
        p.endsWith('package.json') ||
        p.endsWith('index.html')
    );
}

/**
 * Send an SSE event to the client
 */
function sendEvent(res: any, event: SSEEvent): void {
    const data = JSON.stringify(event);
    res.write(`data: ${data}\n\n`);

    // Flush the response if available (for some frameworks)
    if (res.flush) {
        res.flush();
    }
}

/**
 * Convenience export for direct usage
 */
export default createStreamRouter;
