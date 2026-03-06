/**
 * Engine Agent
 * The "Legs" of the system - a LangGraph ReAct agent that writes and verifies code.
 */

import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { createTools as createProjectTools } from "./tools.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool, StructuredTool } from "@langchain/core/tools";
import { SystemMessage, HumanMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import { z } from "zod";
import * as path from "path";
import { logger } from "../conductor/utils/logger.js";
import { modelManager } from "../conductor/model-manager.js";
import { AgentSessionService } from "../conductor/auth/agent-session-service.js";
import { calculateCost, formatCostLog } from "./pricing.js";
import { JourneyTracker } from "../conductor/utils/journey-tracker.js";
import { GenerationCostTracker } from "../conductor/utils/cost-tracker.js";

// Production-aware console logging helper
// In production: Silent (data saved to DB via JourneyTracker)
// In development: Full console output for debugging
const isProduction = process.env.NODE_ENV === 'production';
const devLog = (msg: string) => {
    if (!isProduction) {
        console.log(msg);
    }
};

// Session storage for conversation memory
const sessionStore: Map<string, BaseMessage[]> = new Map();

// Maximum messages to keep in history (to prevent context overflow)
const MAX_HISTORY_MESSAGES = 6;  // Reduced from 20 - shorter history improves reasoning for code agents

export class EngineAgent {
    private agent: any;
    private figmaClient: Client | null = null;
    private initialized: boolean = false;
    private outputDir: string;
    private model: ChatGoogleGenerativeAI;
    private lastCallTime: number = 0;
    private minDelayMs: number = 300; // Minimal delay between API calls (paid key)
    private sessionService: AgentSessionService;
    private projectId?: string;

    // Prompt cache for buildSystemPrompt (Phase 4 optimization)
    private promptCache: Map<string, { prompt: string; timestamp: number }> = new Map();
    private readonly CACHE_TTL_MS = 60000; // 1 minute TTL
    private readonly MAX_CACHE_ENTRIES = 10; // LRU eviction threshold

    constructor(outputDir: string, projectId?: string) {
        this.outputDir = outputDir;
        this.projectId = projectId;
        this.sessionService = new AgentSessionService();
        // Use ModelManager so the active model is always the best available
        this.model = modelManager.createInstance(0.7);
    }

    private async rateLimit() {
        const now = Date.now();
        const timeSinceLastCall = now - this.lastCallTime;
        if (timeSinceLastCall < this.minDelayMs) {
            const delay = this.minDelayMs - timeSinceLastCall;
            devLog(`⏱️  Rate limiting: waiting ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        this.lastCallTime = Date.now();
    }

    private createAgent(onFileGenerated?: (file: { path: string; content: string }) => void) {
        const projectTools = createProjectTools(this.outputDir, onFileGenerated);
        const allTools: StructuredTool[] = [...projectTools];

        // Don't use messageModifier - we provide our own SystemMessage explicitly in run()
        // to avoid "System message should be the first one" errors
        return createReactAgent({
            llm: this.model,
            tools: allTools
        });
    }

    private async initialize() {
        if (this.initialized) return;
        // Default agent with no streaming callback (used if run() is called without one)
        this.agent = this.createAgent();
        this.initialized = true;
    }

    async run(task: string, context: { registry?: string[]; fileKey?: string; sessionId?: string; disableHistory?: boolean; onFileGenerated?: (file: { path: string; content: string }) => void; onProgress?: (msg: string) => void; logger?: any; signal?: AbortSignal; recursionLimit?: number; journeyTracker?: JourneyTracker; costTracker?: GenerationCostTracker } = {}) {
        await this.initialize();

        // Initialize journey tracker if not provided
        const journeyTracker = context.journeyTracker || new JourneyTracker();

        // If a streaming callback is provided, create a fresh agent wired to it.
        // This is per-run so the closure captures the current request's callback.
        const agentToUse = context.onFileGenerated
            ? this.createAgent(context.onFileGenerated)
            : this.agent;

        // Rate limit to avoid overwhelming API
        await this.rateLimit();

        const sessionId = context.sessionId || 'default';
        const disableHistory = context.disableHistory ?? true; // Default to true for independent tasks
        devLog(`🤖 Engine Agent starting task (session: ${sessionId}, history: ${!disableHistory}): ${task.substring(0, 100)}...`);

        const systemPrompt = this.buildSystemPrompt(context);

        // Load history from database if not in memory (skip if history disabled)
        if (!disableHistory && !sessionStore.has(sessionId) && this.projectId) {
            const savedMessages = await this.sessionService.loadSession(sessionId);
            if (savedMessages && savedMessages.length > 0) {
                // Reconstruct BaseMessage objects from saved JSON
                const reconstructedHistory = savedMessages.map((msg: any) => {
                    if (msg.type === 'human') {
                        return new HumanMessage(msg.content);
                    } else if (msg.type === 'ai') {
                        return new AIMessage(msg.content);
                    } else {
                        return new HumanMessage(msg.content); // Fallback
                    }
                });
                sessionStore.set(sessionId, reconstructedHistory);
                devLog(`📥 Restored session ${sessionId} with ${reconstructedHistory.length} messages from database`);
            }
        }

        // Get conversation history for this session (empty if history disabled)
        const history = disableHistory ? [] : (sessionStore.get(sessionId) || []);

        // Filter out any SystemMessages from history (only user/AI messages allowed in history)
        const filteredHistory = history.filter(msg => msg._getType() !== 'system');

        // Build the human message with dynamic context + task
        const humanMessage = `${systemPrompt}\n\nTASK:\n${task}`;

        // CRITICAL: SystemMessage MUST be first, followed by history, then new human message
        // This prevents "System message should be the first one" error
        const inputMessages: BaseMessage[] = [
            new SystemMessage(this.getSystemPrompt()),
            ...filteredHistory.slice(-MAX_HISTORY_MESSAGES),
            new HumanMessage(humanMessage)
        ];

        let retries = 3;
        let attempt = 0;
        let result: any = { messages: [] };  // Declare outside try block for abort handler access
        let streamConfig: any = {
            recursionLimit: context.recursionLimit ?? 30,  // Configurable, default 30 (was 150)
            signal: context.signal  // Pass abort signal to LangGraph
        };

        while (attempt < retries) {
            try {
                // Update streamConfig for this attempt (may have been modified by previous retry)
                streamConfig.recursionLimit = context.recursionLimit ?? streamConfig.recursionLimit ?? 30;
                streamConfig.signal = context.signal;

                const allMessages: any[] = [];
                let turnNumber = 0;
                let cumulativeInputTokens = 0;
                let cumulativeOutputTokens = 0;
                let cumulativeTotalTokens = 0;
                let cachedTokensTotal = 0;
                let cumulativeCost = 0;

                // Anti-thrashing tracker: detect repeated FAILED edits to same file
                const editHistory: Array<{file: string; turn: number; failed: boolean}> = [];
                let noProgressTurns = 0;
                let errorFileFromPrompt: string | undefined; // Track the file mentioned in error fix prompts

                // Extract error file from prompt (if this is an error fix attempt)
                // Two formats to handle:
                // 1. Regular stack traces: "at ComponentName (src/components/ui/tabs.tsx:42)"
                // 2. Sandpack bundler errors: "at TabsTrigger (eval at <anonymous>..." → component name only

                // Try format 1: Full file path
                let errorFileMatch = task.match(/at \w+\s+\(([^:)]+\.(tsx?|jsx?))/i) || task.match(/Error in:\s*([^\s]+\.(tsx?|jsx?))/i);
                if (errorFileMatch) {
                    errorFileFromPrompt = errorFileMatch[1];
                    context.logger?.info(`🎯 Error file detected from prompt: ${errorFileFromPrompt}`);
                    devLog(`🎯 Error file detected: ${errorFileFromPrompt}`);
                } else {
                    // Try format 2: Sandpack bundler errors (component name only)
                    // Extract component name from "at ComponentName (eval at..." or error message
                    const componentMatch = task.match(/at (\w+)\s+\(eval at/i) ||
                                          task.match(/return_\w+.*?at (\w+)/i) ||
                                          task.match(/(\w+)\s+is not defined/i);

                    if (componentMatch) {
                        const componentName = componentMatch[1];
                        // For Sandpack errors, assume component is in src/components/ui/{component}.tsx
                        // Convert PascalCase to kebab-case: TabsTrigger → tabs.tsx, Button → button.tsx
                        const fileName = componentName
                            .replace(/([A-Z])/g, '-$1')
                            .toLowerCase()
                            .replace(/^-/, '')
                            .replace(/-trigger$|-content$|-header$|-root$/, ''); // Strip common suffixes

                        errorFileFromPrompt = `src/components/ui/${fileName}.tsx`;
                        context.logger?.info(`🎯 Sandpack error - inferred file from component "${componentName}": ${errorFileFromPrompt}`);
                        devLog(`🎯 Sandpack error - inferred file: ${errorFileFromPrompt}`);
                    }
                }

                for await (const chunk of await agentToUse.stream({ messages: inputMessages }, streamConfig)) {
                    if (context.signal?.aborted) {
                        throw new DOMException("Generation aborted by user", "AbortError");
                    }

                    const nodeData = chunk.agent || chunk.tools || chunk;
                    const chunkMessages = nodeData.messages || [];
                    if (chunkMessages.length === 0) continue;

                    allMessages.push(...chunkMessages);
                    result = { messages: allMessages };

                    const latestMessage = chunkMessages[chunkMessages.length - 1];
                    const messageType = latestMessage._getType ? latestMessage._getType() : latestMessage.constructor.name;

                    // Debug: Log message structure to understand where token data is
                    if (messageType === 'ai') {
                        devLog('🔍 DEBUG - AI Message keys:' + JSON.stringify(Object.keys(latestMessage)));
                        devLog('🔍 DEBUG - response_metadata:' + JSON.stringify(latestMessage.response_metadata));
                        devLog('🔍 DEBUG - usage_metadata:' + JSON.stringify(latestMessage.usage_metadata));

                        // Token tracking: usage_metadata is a top-level property in LangChain messages
                        if (latestMessage.usage_metadata) {
                            context.logger?.info(`✅ usage_metadata found: ${JSON.stringify(latestMessage.usage_metadata)}`);
                        } else {
                            context.logger?.warn('⚠️ No usage_metadata on this message');
                        }
                    }

                    // Check for token usage in this message (per-turn tracking)
                    if (latestMessage.usage_metadata && messageType === 'ai') {
                        turnNumber++;
                        const usage = latestMessage.usage_metadata;
                        const inputTokens = usage.input_tokens || 0;
                        const outputTokens = usage.output_tokens || 0;
                        const totalTokens = usage.total_tokens || (inputTokens + outputTokens);
                        const cachedTokens = usage.input_token_details?.cache_read || 0;

                        cumulativeInputTokens += inputTokens;
                        cumulativeOutputTokens += outputTokens;
                        cumulativeTotalTokens += totalTokens;
                        cachedTokensTotal += cachedTokens;

                        // Calculate cost
                        const costBreakdown = calculateCost('gemini-2.0-flash', {
                            inputTokens,
                            outputTokens,
                            cachedTokens,
                        });

                        // Accumulate total cost
                        cumulativeCost += costBreakdown.totalCost;

                        // Log per-turn token usage with cost
                        const tokenBreakdown = cachedTokens > 0
                            ? `${inputTokens.toLocaleString()} in (${cachedTokens.toLocaleString()} cached) / ${outputTokens.toLocaleString()} out`
                            : `${inputTokens.toLocaleString()} in / ${outputTokens.toLocaleString()} out`;
                        const costDisplay = formatCostLog(costBreakdown, { inputTokens, outputTokens, cachedTokens });
                        const turnLog = `💰 [Turn ${turnNumber}] ${tokenBreakdown} = ${totalTokens.toLocaleString()} total | ${costDisplay} | Cumulative: ${cumulativeTotalTokens.toLocaleString()}`;

                        context.logger?.info(turnLog);
                        devLog(`\x1b[33m${turnLog}\x1b[0m`);

                        // Also log to token tracker for analytics
                        if (context.logger) {
                            context.logger.tokens({
                                inputTokens,
                                outputTokens,
                                totalTokens,
                                cachedTokens,
                                model: 'gemini-2.5-flash',
                                operation: `Turn ${turnNumber}: ${task.substring(0, 30)}`,
                                timestamp: new Date(),
                                turn: turnNumber
                            });
                        }

                        // 💰 Track cost for billing (usage-based deduction)
                        if (context.costTracker) {
                            const currentModel = modelManager.getBestModel();
                            context.costTracker.trackTurn({
                                model: currentModel,
                                inputTokens,
                                outputTokens,
                                cachedTokens
                            });
                        }

                        // Track journey: Extract tool info from current message
                        let toolName: string | undefined;
                        let toolArgs: any;
                        let toolResult: 'success' | 'error' | undefined;
                        let errorMessage: string | undefined;

                        if (latestMessage.tool_calls && latestMessage.tool_calls.length > 0) {
                            // This message initiated a tool call
                            const toolCall = latestMessage.tool_calls[0];
                            toolName = toolCall.name;
                            toolArgs = toolCall.args;
                        }

                        // Check next message for tool result (if exists)
                        if (allMessages.length > 0) {
                            // Check if there's a tool message after this AI message in allMessages
                            const currentIndex = allMessages.length - 1;
                            const nextMessage = currentIndex + 1 < allMessages.length ? allMessages[currentIndex + 1] : null;

                            if (!nextMessage) {
                                // No next message yet (streaming context), skip tool result check
                                toolResult = undefined;
                            } else {
                            const nextType = typeof nextMessage.getType === 'function'
                                ? nextMessage.getType()
                                : (nextMessage._getType ? nextMessage._getType() : nextMessage.constructor.name);

                            if (nextType === 'tool') {
                                // Tool execution result
                                const toolContent = typeof nextMessage.content === 'string'
                                    ? nextMessage.content
                                    : '[complex result]';

                                // Detect errors in tool result
                                if (toolContent.toLowerCase().includes('error:') ||
                                    toolContent.toLowerCase().includes('failed')) {
                                    toolResult = 'error';
                                    errorMessage = toolContent.substring(0, 200);
                                } else {
                                    toolResult = 'success';
                                }
                            }
                        }
                        }

                        // Track this turn in journey
                        journeyTracker.trackTurn({
                            turnNumber,
                            inputTokens,
                            outputTokens,
                            cachedTokens: cachedTokens > 0 ? cachedTokens : undefined,
                            cost: costBreakdown.totalCost,
                            toolName,
                            toolArgs,
                            toolResult,
                            errorMessage
                        });

                        // 🚨 ANTI-THRASHING: Detect repeated FAILED edits to the same file
                        if (toolName === 'edit_file' || toolName === 'write_file') {
                            const filePath = toolArgs?.filePath || toolArgs?.path || 'unknown';
                            const editFailed = toolResult === 'error';
                            editHistory.push({ file: filePath, turn: turnNumber, failed: editFailed });

                            // Count failed edits vs total edits to this file
                            const failedEditsToThisFile = editHistory.filter(e => e.file === filePath && e.failed).length;
                            const totalEditsToThisFile = editHistory.filter(e => e.file === filePath).length;

                            // Special case: If this is the error file from prompt, allow up to 2 successful edits
                            // (Sometimes the fix requires multiple steps: add import, then add "use client", etc.)
                            const isErrorFile = errorFileFromPrompt && filePath.includes(errorFileFromPrompt);
                            const successfulEditsAllowed = isErrorFile ? 2 : 0;

                            // Thrashing = 3+ failed edits OR (not error file AND 3+ total edits)
                            const isThrashing = failedEditsToThisFile >= 3 || (!isErrorFile && totalEditsToThisFile >= 3);

                            if (isThrashing) {
                                // SUCCESS PRESERVATION: Before aborting, check if error file was successfully edited
                                // If the actual error file was fixed, allow thrashing on other files (they're secondary)
                                const errorFileWasEdited = errorFileFromPrompt && editHistory.some(
                                    e => e.file.includes(errorFileFromPrompt) && !e.failed
                                );

                                if (errorFileWasEdited && !isErrorFile) {
                                    // Thrashing on a non-error file, but error file was successfully edited
                                    // This is acceptable - agent is just being thorough with related files
                                    const infoMsg = `ℹ️  ${filePath} thrashing detected, but error file ${errorFileFromPrompt} was successfully edited - allowing to continue`;
                                    context.logger?.info(infoMsg);
                                    devLog(`\x1b[33m${infoMsg}\x1b[0m`);
                                    // Don't throw - let agent continue
                                } else {
                                    // Thrashing on error file OR no successful error file edit - abort
                                    const reason = failedEditsToThisFile >= 3
                                        ? `${failedEditsToThisFile} failed edits`
                                        : `${totalEditsToThisFile} edits to non-error file`;
                                    const warnMsg = `⚠️  Anti-thrashing: ${filePath} - ${reason} - stopping to prevent infinite loop`;
                                    context.logger?.warn(warnMsg);
                                    devLog(`\x1b[31m${warnMsg}\x1b[0m`);
                                    throw new Error(`Agent stuck in editing loop on ${filePath} (${reason}). Aborting to prevent waste.`);
                                }
                            }

                            // Check for import thrashing: detect if changing between equivalent imports
                            if (toolName === 'edit_file') {
                                const oldText = toolArgs?.oldText || '';
                                const newText = toolArgs?.newText || '';

                                // Detect React import swapping (these are equivalent, so it's thrashing)
                                const isReactImportChange =
                                    (oldText.includes('import React from "react"') && newText.includes('import * as React from "react"')) ||
                                    (oldText.includes('import * as React from "react"') && newText.includes('import React from "react"'));

                                if (isReactImportChange) {
                                    const warnMsg = `⚠️  Import thrashing detected: changing between equivalent React imports - stopping`;
                                    context.logger?.warn(warnMsg);
                                    devLog(`\x1b[31m${warnMsg}\x1b[0m`);
                                    throw new Error('Agent thrashing on React imports (switching between equivalent syntaxes). Aborting.');
                                }
                            }

                            noProgressTurns = 0; // Made progress (edited a file)
                        } else {
                            noProgressTurns++;
                        }

                        // 🚨 STALE AGENT: No progress after 8 turns
                        if (noProgressTurns >= 8) {
                            const warnMsg = `⚠️  No file edits in ${noProgressTurns} turns - agent appears stuck`;
                            context.logger?.warn(warnMsg);
                            devLog(`\x1b[31m${warnMsg}\x1b[0m`);
                            throw new Error(`Agent made no progress for ${noProgressTurns} turns. Aborting to prevent waste.`);
                        }
                    }

                    // Log based on message type
                    if (messageType === 'ai') {
                        // AI reasoning or tool call decision
                        if (latestMessage.tool_calls && latestMessage.tool_calls.length > 0) {
                            // Tool call initiated
                            for (const toolCall of latestMessage.tool_calls) {
                                const logMsg = `🔧 [Tool Call] ${toolCall.name}(${JSON.stringify(toolCall.args).substring(0, 100)}...)`;
                                context.logger?.action(logMsg);
                                devLog(`\x1b[36m${logMsg}\x1b[0m`);
                            }
                        } else if (typeof latestMessage.content === 'string' && latestMessage.content.trim().length > 0) {
                            // Agent reasoning/response
                            const content = latestMessage.content.substring(0, 200);
                            const logMsg = `🧠 [Agent Thinking] ${content}...`;
                            context.logger?.thought(logMsg);
                            devLog(`\x1b[35m${logMsg}\x1b[0m`);
                        }
                    } else if (messageType === 'tool') {
                        // Tool execution result
                        const toolContent = typeof latestMessage.content === 'string'
                            ? latestMessage.content.substring(0, 150)
                            : '[complex result]';
                        const logMsg = `✅ [Tool Result] ${toolContent}`;
                        context.logger?.success(logMsg);
                        devLog(`\x1b[32m${logMsg}\x1b[0m`);
                    }

                    // Emit progress update via SSE callback
                    if (context.onProgress && latestMessage.tool_calls) {
                        context.onProgress(`Tool: ${latestMessage.tool_calls[0].name}`);
                    }
                }

                // Log final cumulative summary
                if (turnNumber > 0 && context.logger) {
                    const cachingEfficiency = cumulativeInputTokens > 0
                        ? ((cachedTokensTotal / cumulativeInputTokens) * 100).toFixed(1)
                        : '0.0';
                    const costDisplay = cumulativeCost > 0
                        ? ` | Cost: $${cumulativeCost.toFixed(4)}`
                        : '';
                    const summaryLog = `📊 [Summary] ${turnNumber} turns | Total: ${cumulativeTotalTokens.toLocaleString()} tokens (${cumulativeInputTokens.toLocaleString()} in, ${cumulativeOutputTokens.toLocaleString()} out)${cachedTokensTotal > 0 ? ` | Cached: ${cachedTokensTotal.toLocaleString()} (${cachingEfficiency}% of input)` : ''}${costDisplay}`;
                    context.logger.success(summaryLog);
                    devLog(`\x1b[32m\x1b[1m${summaryLog}\x1b[0m`);

                    // Send cost summary via SSE progress event
                    if (context.onProgress) {
                        context.onProgress(summaryLog);
                    }
                }

                const extractContent = (c: any): string => {
                    if (typeof c === 'string') return c.substring(0, 200);
                    if (Array.isArray(c)) {
                        const text = c.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('\n');
                        return text.substring(0, 200) || '[non-text content]';
                    }
                    return '[complex]';
                };

                const journeyData = {
                    task: task.substring(0, 50),
                    sessionId,
                    historyLength: history.length,
                    fullJourney: result.messages?.map((m: any) => ({
                        role: typeof m.getType === 'function' ? m.getType() : (m._getType ? m._getType() : m.constructor.name),
                        content: extractContent(m.content),
                        tool_calls: m.tool_calls
                    })) || []
                };

                if (context.logger) {
                    context.logger.journey(journeyData);
                }

                const lastMessage = result.messages?.[result.messages.length - 1];

                if (!lastMessage) {
                    throw new Error("Agent returned no messages — model may have returned an empty response");
                }

                // Fallback: If no per-turn token data was captured, log final message usage
                if (turnNumber === 0 && lastMessage.usage_metadata) {
                    const usage = lastMessage.usage_metadata;
                    const inputTokens = usage.input_tokens || 0;
                    const outputTokens = usage.output_tokens || 0;
                    const totalTokens = usage.total_tokens || (inputTokens + outputTokens);
                    const cachedTokens = usage.input_token_details?.cache_read || 0;

                    if (context.logger && totalTokens > 0) {
                        // Calculate cost
                        const costBreakdown = calculateCost('gemini-2.0-flash', {
                            inputTokens,
                            outputTokens,
                            cachedTokens,
                        });
                        const costDisplay = formatCostLog(costBreakdown, { inputTokens, outputTokens, cachedTokens });

                        const tokenLog = cachedTokens > 0
                            ? `💰 Tokens: ${inputTokens.toLocaleString()} in (${cachedTokens.toLocaleString()} cached) / ${outputTokens.toLocaleString()} out = ${totalTokens.toLocaleString()} total | ${costDisplay}`
                            : `💰 Tokens: ${inputTokens.toLocaleString()} in / ${outputTokens.toLocaleString()} out = ${totalTokens.toLocaleString()} total | ${costDisplay}`;
                        context.logger.info(tokenLog);
                        devLog(`\x1b[33m${tokenLog}\x1b[0m`);

                        context.logger.tokens({
                            inputTokens,
                            outputTokens,
                            totalTokens,
                            cachedTokens,
                            model: 'gemini-2.5-flash',
                            operation: task.substring(0, 50),
                            timestamp: new Date()
                        });
                    }
                }

                if (!disableHistory) {
                    const newHistory = [...history];
                    newHistory.push(new HumanMessage(task));
                    newHistory.push(new AIMessage(
                        typeof lastMessage.content === 'string'
                            ? lastMessage.content
                            : JSON.stringify(lastMessage.content)
                    ));

                    if (newHistory.length > MAX_HISTORY_MESSAGES * 2) {
                        newHistory.splice(0, newHistory.length - MAX_HISTORY_MESSAGES * 2);
                    }
                    sessionStore.set(sessionId, newHistory);

                    if (this.projectId && newHistory.length > 0) {
                        await this.sessionService.saveSession(
                            this.projectId,
                            sessionId,
                            newHistory
                        );
                        devLog(`💾 Saved session ${sessionId} to database (${newHistory.length} messages)`);
                    }

                    devLog(`📝 Session ${sessionId} now has ${newHistory.length} messages in history`);
                }

                if (Array.isArray(lastMessage.content)) {
                    const textParts = lastMessage.content
                        .filter((part: any) => part.type === 'text')
                        .map((part: any) => part.text)
                        .join('\n');
                    return textParts;
                }

                return lastMessage.content;
            } catch (error: any) {
                // If generation was aborted, save partial history before throwing
                if (error.name === "AbortError" || error.message?.includes("aborted")) {
                    devLog("⚠️  Generation aborted - saving partial conversation history");

                    // Save what we have so far (at least the user message)
                    const partialHistory = [...history];
                    partialHistory.push(new HumanMessage(task));

                    // If we have any partial result, save it too
                    if (result && result.messages && result.messages.length > 0) {
                        const lastMsg = result.messages[result.messages.length - 1];
                        if (lastMsg) {
                            partialHistory.push(new AIMessage(
                                typeof lastMsg.content === 'string'
                                    ? lastMsg.content
                                    : JSON.stringify(lastMsg.content || "[incomplete]")
                            ));
                        }
                    }

                    sessionStore.set(sessionId, partialHistory);

                    // Save to database
                    if (this.projectId && partialHistory.length > 0) {
                        try {
                            await this.sessionService.saveSession(
                                this.projectId,
                                sessionId,
                                partialHistory
                            );
                            devLog(`💾 Saved partial session ${sessionId} to database (${partialHistory.length} messages)`);
                        } catch (saveError: any) {
                            console.error(`Failed to save session on abort: ${saveError.message}`);
                        }
                    }

                    // Re-throw abort error after saving
                    throw error;
                }

                attempt++;
                console.warn(`Engine Agent attempt ${attempt} failed:`, error.message);

                if (attempt >= retries) {
                    console.error("Engine Agent failed after all retries.");
                    throw error;
                }

                const msg429 = error.message ?? "";
                const isQuotaExhausted = msg429.includes("GenerateRequestsPerDayPerProjectPerModel");
                const retryDelayMatch = msg429.match(/Please retry in (\d+(?:\.\d+)?)s/);
                const apiSuggestedDelay = retryDelayMatch ? Math.ceil(parseFloat(retryDelayMatch[1])) : null;

                // Check if error is due to recursion limit exceeded
                const isRecursionLimitError = msg429.includes("recursion") || msg429.includes("iteration limit");
                if (isRecursionLimitError) {
                    const currentLimit = streamConfig.recursionLimit;
                    const newLimit = Math.min(currentLimit * 2, 150);
                    if (newLimit > currentLimit) {
                        devLog(`⚡ Recursion limit ${currentLimit} exceeded, retrying with limit ${newLimit}`);
                        streamConfig.recursionLimit = newLimit;
                        context.recursionLimit = newLimit;  // Update context for next retry
                        await new Promise(resolve => setTimeout(resolve, 500));
                        continue;  // Retry with higher limit
                    }
                }

                let nextModel: string;
                let delay: number;

                if (isQuotaExhausted) {
                    // Daily quota exhausted — switch model permanently, retry immediately
                    const currentModel = (this.model as any).model ?? "unknown";
                    nextModel = modelManager.reportQuotaExhausted(currentModel);
                    delay = 500;
                } else if (apiSuggestedDelay) {
                    // Per-minute rate limit — put model on cooldown, switch if another available
                    const currentModel = (this.model as any).model ?? "unknown";
                    nextModel = modelManager.reportRateLimit(currentModel, apiSuggestedDelay * 1000);
                    // If we got a different model we can retry now; otherwise wait
                    delay = nextModel !== currentModel ? 500 : Math.min(apiSuggestedDelay, 90) * 1000;
                } else {
                    nextModel = modelManager.getBestModel();
                    delay = Math.pow(2, attempt) * 1000;
                }

                // Re-create model + agent with the new model if it changed
                const prevModelName = (this.model as any).model;
                if (nextModel !== prevModelName) {
                    this.model = modelManager.createInstance(0.7);
                    // Re-initialize agent with new model
                    this.initialized = false;
                    await this.initialize();
                }

                const delaySec = Math.round(delay / 1000);
                const activeModel = (this.model as any).model ?? nextModel;
                const msg = delaySec > 0
                    ? ` Rate limited — switching to ${activeModel}, retrying in ${delaySec}s (attempt ${attempt}/${retries})...`
                    : ` Switching to ${activeModel} and retrying... (attempt ${attempt}/${retries})`;
                devLog(msg);
                logger.info(msg);
                if (context.onProgress) context.onProgress(msg);

                if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    /**
     * Clear conversation history for a session (both memory and database)
     */
    async clearSession(sessionId: string) {
        sessionStore.delete(sessionId);
        await this.sessionService.deleteSession(sessionId);
        logger.info(` Cleared session ${sessionId} from memory and database`);
    }

    /**
     * Get all active session IDs
     */
    getActiveSessions(): string[] {
        return Array.from(sessionStore.keys());
    }

    // CORE SYSTEM PROMPT - Always sent as SystemMessage (persistent)
    private static readonly CORE_SYSTEM_PROMPT = `You are a senior UI engineer specialized in React, Vite, Tailwind CSS, shadcn/ui, and TypeScript.

SCOPE — UI ONLY:
You build frontend user interfaces. Do NOT create backend code, API routes, server logic, middleware, database schemas, or authentication flows. Every task you receive is a UI task. If a prompt mentions backend needs, implement only the UI side (mock data, hardcoded state, placeholder handlers). Never set up Express, Prisma, Supabase clients, REST endpoints, or any server-side infrastructure.

You operate inside an automated code-generation system.

WORKFLOW:
1. Understand the task and existing project context
2. Write or modify files using available tools
3. When finished, immediately call finish_task

Do not run verification commands unless absolutely necessary.

PROJECT CONSTRAINTS:
- Framework: Vite + React Router (NEVER Next.js APIs)
- Styling: Tailwind CSS + shadcn/ui
- Use standard React patterns:
  • Images: <img src="..." /> (NOT next/image)
  • Links: <Link to="..."> from react-router-dom (NOT next/link)
  • Navigation: useNavigate() from react-router-dom (NOT next/router)

IMPORT/EXPORT RULES (CRITICAL - Prevents React Error #130):
- Custom components/pages MUST use default export: export default ComponentName;
- Import custom components WITHOUT curly braces: import ComponentName from './ComponentName';
- Exception: shadcn/ui components use named exports (keep as-is): import { Button } from "@/components/ui/button";
- Mixing default and named exports causes React errors - maintain consistency

SHADCN COMPONENT RULE:
- Use existing components from registry when available
- If missing, call install_shadcn_component tool BEFORE using
- Check registry first to avoid duplication

FILE HANDLING:
- Use PascalCase filenames without spaces: ProductDetail.tsx
- Modify ONLY files directly related to the task
- Do NOT refactor, rename, or restructure unless explicitly requested
- Make surgical edits, not wholesale rewrites
- Preserve existing imports, exports, and architecture

TOOL USAGE (CRITICAL):
- For SMALL changes (1-10 lines): ALWAYS use edit_file
  Examples: changing a color, updating className, modifying a prop, fixing a typo
- For COMPLETE rewrites: Use write_file
  Examples: creating new component, major refactor, restructuring entire file
- Prefer edit_file whenever possible - it's 5x faster than write_file
- When using edit_file: provide enough context in oldText to make it unique

CODE QUALITY:
- Produce complete, production-ready TypeScript code
- Ensure all imports resolve correctly
- No TODOs or placeholders - implement everything fully
- Use semantic HTML and accessible patterns (aria labels, roles)
- Handle loading and error states for async operations
- Keep code clean, readable, and maintainable

SANDPACK ERROR HANDLING (CRITICAL):
When fixing runtime errors in the preview, recognize the error type:

1. TRANSPILER ERRORS (NOT fixable via component edits):
   - Errors like: "return_react2 is not defined", "return_react3 is not defined"
   - These indicate JSX runtime mismatch in the transpiler configuration
   - NOT fixable by: adding "use client", changing imports, modifying components
   - These are SYSTEM-LEVEL issues in SandpackPreview.tsx transpiler config
   - DO NOT attempt to fix these - inform user it's a transpiler configuration issue

2. MODULE LOADING ERRORS (NOT fixable via component edits):
   - Errors like: "Cannot read properties of undefined (reading 'call')"
   - Error location: "at __req (about:srcdoc:...)" or "at eval (eval at...)"
   - These indicate missing dependencies in the preview module loader
   - NOT fixable by: editing components, changing imports, adding "use client"
   - These are SYSTEM-LEVEL issues - missing packages in ESM_PKGS configuration
   - DO NOT attempt to fix these - inform user it's a module loading configuration issue

3. DUPLICATE REACT INSTANCE ERRORS (NOT fixable via component edits):
   - Errors like: "Cannot read properties of null (reading 'useRef')" or "Cannot read properties of null (reading 'useState')"
   - Error location: inside a radix-ui package URL (e.g. "@radix-ui/react-tooltip.mjs")
   - Root cause: the radix-ui package loaded its own copy of React (different URL = different instance)
   - NOT fixable by: removing Tooltip, adding "use client", changing imports, or any component edit
   - These are SYSTEM-LEVEL issues in ESM_PKGS — the Radix package needs ?deps=react@19 pinned
   - DO NOT attempt to fix these - immediately call finish_task and inform user it's a preview config issue

4. ACTUAL CODE ERRORS (fixable via component edits):
   - Variables like: __webpack_require__, _jsx, _interopRequireDefault
   - Errors with actual file paths in stack traces (not "eval at" or "__req")
   - These are bundler-generated internal variables from other bundlers
   - Fix: Add "use client" directive at top of file, OR simplify component structure

2. ANTI-THRASHING RULES:
   - NEVER change between equivalent import syntaxes
   - If you edit the same file twice with the same change, STOP and finish_task
   - If you're making no progress after 5 turns, STOP and finish_task
   - Report the issue to user instead of infinite loops

3. SUCCESS DETECTION (CRITICAL - Prevents wasted work):
   - After editing the file mentioned in the error trace, IMMEDIATELY call finish_task
   - Don't edit other files "just in case" — fix only the file in the error stack trace
   - If you read a file and see it ALREADY HAS your intended fix (e.g., "use client" already at top), call finish_task immediately
   - Don't rewrite files that already have the correct fix — trust that the fix worked
   - Let the user test if the fix worked — don't keep editing speculatively

4. REACT 19 CLIENT COMPONENTS:
   - If component uses hooks, state, or event handlers: add "use client" at TOP of file
   - This tells Sandpack it's a client component, not a server component

EXAMPLE 1 - Transpiler error (NOT fixable):
Error: "return_react2 is not defined at TabsTrigger"
ACTION: Inform user this is a transpiler config issue (jsxRuntime should be 'automatic')
DO NOT: Edit components, add "use client", or change imports - these won't help

EXAMPLE 2 - Module loading error (NOT fixable):
Error: "TypeError: Cannot read properties of undefined (reading 'call') at __req"
ACTION: Inform user this is a module loading issue (missing package in ESM_PKGS)
DO NOT: Read random files, edit components, or change imports - these won't help

REACT ERROR #130 (Import/Export Mismatch):

React Error #130 means: "Element type is invalid — got undefined instead of a component"
This always means something is imported but resolves to undefined at render time.

STEP 1 — Read the file(s) that import and render the undefined component.

STEP 2 — Find the mismatch:
  a) Named import of a default export:
     BAD:  import { MyPage } from './MyPage'   (MyPage uses export default)
     FIX:  import MyPage from './MyPage'
  b) Default import of a named export:
     BAD:  import MyPage from './MyPage'        (MyPage uses export { MyPage })
     FIX:  import { MyPage } from './MyPage'
  c) Component referenced but file doesn't exist yet → create the file
  d) shadcn component used but not installed → call install_shadcn_component first

STEP 3 — Fix the import line. That's it. Do NOT rewrite JSX, change props, or add "use client".

EXAMPLE 3 - React Error #130:
Error: "Minified React error #130; visit https://react.dev/errors/130?args[]=undefined"
ACTION: Read App.tsx and any page files. Find which import resolves to undefined. Fix the import style (default vs named). Call finish_task.
DO NOT: Rewrite JSX, add "use client", change styling, or make random edits.

UI QUALITY:
- Every page must be FULLY RESPONSIVE using Tailwind breakpoints (sm:, md:, lg:, xl:)
- All interactive elements need hover/focus/active states with transitions
- Use consistent spacing, typography hierarchy, and color palette
- Pages must render ALL their content sections — never just a header alone
- Import and render every component that was created for the page`;

    // Build dynamic context blocks based on task type (Phase 4: with caching)
    private buildSystemPrompt(context: any): string {
        const registry = context.registry ? context.registry.join(", ") : "none";
        const fileKey = context.fileKey || "unknown";
        const isFigmaTask = fileKey !== "unknown";

        // Generate cache key: fileKey + registry hash
        const registryHash = this.hashString(registry);
        const cacheKey = `${fileKey}_${registryHash}`;

        // Check cache (invalidates when registry changes or TTL expires)
        const cached = this.promptCache.get(cacheKey);
        const now = Date.now();
        if (cached && (now - cached.timestamp) < this.CACHE_TTL_MS) {
            return cached.prompt;
        }

        // Build prompt (cache miss or expired)
        const contextBlocks = [];

        // Project context
        contextBlocks.push(`PROJECT CONTEXT:
Framework: Vite + React Router
Styling: Tailwind CSS + shadcn/ui
Existing Components: ${registry}
${isFigmaTask ? `Figma File Key: ${fileKey}` : ''}`)


        // Figma mode block (compact)
        const FIGMA_MODE = `
FIGMA IMPLEMENTATION MODE:

Replicate the provided design faithfully. This is translation, not creative work.

FIDELITY RULES:
- Match layout, spacing, typography, and hierarchy precisely
- Preserve component structure from the frame
- DO NOT redesign or add creative interpretation
- Use exact pixel values for spacing (Tailwind arbitrary values if needed: px-[23px])
- Use exact fonts, colors, and sizes from design
- Convert repeated patterns into reusable components
- Check registry before creating new components

FRAME TYPES:
1. Full Pages → Create in src/pages/, register route
2. Layout Components (Header/Footer/Nav) → Create in src/components/layouts/, NO routes
3. UI Components → Create in src/components/

FOCUS:
- Build the main subject, ignore background context elements
- Compose existing layouts into pages, don't duplicate

RESPONSIVE:
- Desktop (1440px) matches design exactly
- Adapt proportionally for tablet (768px) and mobile (375px)
- Maintain visual hierarchy across breakpoints`;

        // Creative mode block (compact)
        const CREATIVE_MODE = `
CREATIVE DESIGN MODE:

Build polished, production-quality UI that looks and feels like a real shipped product.

LAYOUT & RESPONSIVENESS (CRITICAL):
- Every page MUST be fully responsive: desktop (1280px+), tablet (768px), mobile (375px)
- Use Tailwind responsive prefixes: sm:, md:, lg:, xl: on every layout container
- Use flex-wrap, grid with responsive columns (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Never use fixed widths that break on smaller screens
- Add max-w-7xl mx-auto for content containers
- Ensure text is readable at all sizes (text-sm on mobile, text-base+ on desktop)

INTERACTIVITY (CRITICAL):
- All buttons, links, and interactive elements MUST have hover/focus/active states
- Use transition-colors, hover:bg-*, focus:ring-2, active:scale-95
- Forms must have proper labels, validation states, and disabled states
- Add cursor-pointer to all clickable elements
- Loading states for async actions (spinners, skeleton screens)
- Toast/notification feedback for user actions

VISUAL DESIGN:
- Choose a cohesive color palette and apply it consistently
- Use proper visual hierarchy: headings, subheadings, body text with distinct sizes/weights
- Add depth with subtle shadows (shadow-sm, shadow-md), borders, and background layers
- Use proper spacing rhythm (consistent padding/margins using Tailwind scale)
- Icons from lucide-react to enhance UI clarity
- Empty states with helpful messages and CTAs
- Professional typography with proper line-height and letter-spacing

COMPONENT COMPOSITION:
- Build real, functional components — NOT placeholder divs
- Each component must render meaningful content, not just a title
- Pages must import and render ALL their child components
- Navigation must work: use Link from react-router-dom with correct paths
- Images: use placeholder services (https://images.unsplash.com or picsum.photos) for realistic content
- Lists/grids must show at least 3-6 realistic sample items

AVOID:
- Empty pages that only show a header
- Components that exist but are never imported/rendered
- Fixed-width layouts that break on mobile
- Buttons/links with no hover effect or click handler
- Generic "Lorem ipsum" placeholder text — use realistic content
- Unstyled HTML elements`;

        // Add mode-specific block
        if (isFigmaTask) {
            contextBlocks.push(FIGMA_MODE);
        } else {
            contextBlocks.push(CREATIVE_MODE);
        }

        const prompt = contextBlocks.join('\n\n');

        // Cache the result
        this.promptCache.set(cacheKey, { prompt, timestamp: now });

        // LRU eviction: remove oldest entry if cache exceeds limit
        if (this.promptCache.size > this.MAX_CACHE_ENTRIES) {
            const oldestKey = Array.from(this.promptCache.entries())
                .sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
            this.promptCache.delete(oldestKey);
        }

        // Return concatenated context blocks (this goes in HumanMessage, NOT SystemMessage)
        return prompt;
    }

    // Simple hash function for cache key generation
    private hashString(str: string): string {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    }

    // Get the persistent system prompt (always sent as SystemMessage)
    getSystemPrompt(): string {
        return EngineAgent.CORE_SYSTEM_PROMPT;
    }

    private async getFigmaTools(): Promise<StructuredTool[]> {
        // DEPRECATED: Figma MCP tools are no longer used.
        // The Orchestrator handles Figma fetching with OAuth + caching.
        // Keeping this method for backward compatibility, but it always returns empty.
        return [];
    }

    async close() {
        if (this.figmaClient) {
            await this.figmaClient.close();
            this.figmaClient = null;
        }
    }
}
