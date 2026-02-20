/**
 * Figma Ingester (Phase 0 — on-demand)
 *
 * Automatically fetches a Figma file and creates the skeleton cache
 * when it doesn't already exist.  Called by FlowMapper before planning.
 *
 * Auth priority:
 *   1. OAuth token passed from the logged-in user (preferred)
 *   2. FIGMA_API_KEY env var (Personal Access Token — server fallback)
 *
 * Cache: context-layer/cache/figma-{fileKey}/
 *   - skeleton.json            ← lean structure for planning
 *   - full-simplified-data.json
 *   - styles.json              ← design tokens
 *   - nodes/                   ← deep per-frame data (populated later)
 *
 * The skeleton is treated as a permanent cache (no TTL).
 * If you need to refresh, delete context-layer/cache/figma-{fileKey}/.
 */

import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { extractDesignTokens } from "../context-layer/figma-modules/extractors/design-tokens.js";
import { simplifiedToSkeleton } from "../context-layer/figma-modules/extractors/skeleton-extractor.js";
import fs from "fs";
import path from "path";
import { logger } from "./utils/logger.js";

/**
 * Ensure the skeleton cache exists for a Figma file.
 * If it already exists, returns immediately (cache hit).
 * Otherwise, fetches the file and writes all cache artefacts.
 *
 * @param fileKey   Figma file key (from the URL / user input)
 * @param figmaToken  User's OAuth token if available; falls back to FIGMA_API_KEY
 * @returns Absolute path to skeleton.json
 */
export async function ingestFigmaFile(
    fileKey: string,
    figmaToken?: string
): Promise<string> {
    const cacheDir = path.resolve(process.cwd(), `context-layer/cache/figma-${fileKey}`);
    const skeletonPath = path.join(cacheDir, "skeleton.json");

    // ── Cache hit ────────────────────────────────────────────────────────────
    if (fs.existsSync(skeletonPath)) {
        logger.info(`[Ingester] Skeleton cache hit for ${fileKey} — skipping fetch`);
        return skeletonPath;
    }

    // ── Auth resolution ───────────────────────────────────────────────────────
    const patKey = process.env.FIGMA_API_KEY || "";
    const useOAuth = !!figmaToken;

    if (!useOAuth && !patKey) {
        throw new Error(
            "No Figma credentials available. " +
            "Connect Figma OAuth in Settings, or set FIGMA_API_KEY in .env."
        );
    }

    logger.info(`[Ingester] Phase 0 — fetching ${fileKey} (auth: ${useOAuth ? "OAuth" : "PAT"})...`);

    const figmaService = new FigmaService({
        figmaApiKey: patKey,
        figmaOAuthToken: figmaToken || "",
        useOAuth
    });

    // ── Single API call ───────────────────────────────────────────────────────
    const rawData = await figmaService.getRawFile(fileKey, 3);

    logger.info(`[Ingester] File fetched — simplifying...`);

    const simplified = simplifyRawFigmaObject(rawData, allExtractors, { maxDepth: 3 });

    // ── Create cache directory ────────────────────────────────────────────────
    fs.mkdirSync(path.join(cacheDir, "nodes"), { recursive: true });

    // ── Skeleton (lean — for planning) ────────────────────────────────────────
    const skeleton = simplifiedToSkeleton(simplified, 3);
    fs.writeFileSync(skeletonPath, JSON.stringify(skeleton, null, 2));

    // ── Full simplified data (for orchestrator deep inspection) ───────────────
    fs.writeFileSync(
        path.join(cacheDir, "full-simplified-data.json"),
        JSON.stringify(simplified, null, 2)
    );

    // ── Design tokens ─────────────────────────────────────────────────────────
    const tokens = extractDesignTokens(simplified.globalVars);
    fs.writeFileSync(path.join(cacheDir, "styles.json"), JSON.stringify(tokens, null, 2));

    const sizeKb = (fs.statSync(skeletonPath).size / 1024).toFixed(1);
    logger.info(`[Ingester] ✅ Ingested ${fileKey} — skeleton: ${sizeKb} KB`);

    return skeletonPath;
}
