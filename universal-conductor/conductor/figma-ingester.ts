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
 * Cache Strategy (Zero filesystem bloat):
 *   - In-memory: Map cache for same-request optimization (fast, ephemeral)
 *   - Database: figma_cache table with 24-hour TTL (persistent, auto-cleanup)
 *   - NO filesystem cache (avoids accumulation, Vercel compatible)
 *
 * Cache contents:
 *   - skeleton (lean structure for planning)
 *   - styles (design tokens)
 *   - Frame data cached separately by orchestrator
 */

import { FigmaService } from "../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, allExtractors } from "../context-layer/figma-modules/extractors/index.js";
import { extractDesignTokens } from "../context-layer/figma-modules/extractors/design-tokens.js";
import { simplifiedToSkeleton } from "../context-layer/figma-modules/extractors/skeleton-extractor.js";
import { FigmaCacheService } from "./auth/figma-cache-service.js";
import { logger } from "./utils/logger.js";

const cacheService = new FigmaCacheService();

// In-memory cache for same-request optimization (ephemeral)
const memoryCache = new Map<string, { skeleton: any; styles: any; timestamp: number }>();
const MEMORY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Ensure the skeleton cache exists for a Figma file.
 * If it already exists, returns immediately (cache hit).
 * Otherwise, fetches the file and caches to database.
 *
 * @param fileKey   Figma file key (from the URL / user input)
 * @param projectId  Supabase project UUID (for database cache)
 * @param figmaToken  User's OAuth token if available; falls back to FIGMA_API_KEY
 * @returns Skeleton data object (NOT a file path)
 */
export async function ingestFigmaFile(
    fileKey: string,
    projectId?: string,
    figmaToken?: string
): Promise<any> {
    // ── In-memory cache hit (fastest) ────────────────────────────────────────
    const cacheKey = `${projectId || 'default'}-${fileKey}`;
    const cached = memoryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < MEMORY_CACHE_TTL) {
        logger.info(`[Ingester] Skeleton cache hit (memory) for ${fileKey}`);
        return cached.skeleton;
    }

    // ── Database cache hit ───────────────────────────────────────────────────
    if (projectId) {
        const cachedSkeleton = await cacheService.get(projectId, fileKey, 'skeleton');
        if (cachedSkeleton) {
            logger.info(`[Ingester] Skeleton cache hit (database) for ${fileKey}`);
            // Store in memory for subsequent requests
            memoryCache.set(cacheKey, {
                skeleton: cachedSkeleton,
                styles: await cacheService.get(projectId, fileKey, 'styles'),
                timestamp: Date.now()
            });
            return cachedSkeleton;
        }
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

    // ── Fetch from Figma API ─────────────────────────────────────────────────
    const rawData = await figmaService.getRawFile(fileKey, 3);

    logger.info(`[Ingester] File fetched — simplifying...`);

    const simplified = simplifyRawFigmaObject(rawData, allExtractors, { maxDepth: 4 });

    // ── Extract skeleton and tokens ───────────────────────────────────────────
    const skeleton = simplifiedToSkeleton(simplified, 4);
    const tokens = extractDesignTokens(simplified.globalVars);

    // ── Cache to database (persistent, 24h TTL) ───────────────────────────────
    if (projectId) {
        await Promise.all([
            cacheService.set(projectId, fileKey, 'skeleton', skeleton),
            cacheService.set(projectId, fileKey, 'styles', tokens)
        ]).catch(err => {
            logger.warn(`[Ingester] Failed to cache to database: ${err.message}`);
            // Don't fail the ingestion if database cache fails
        });
        logger.info(`[Ingester] 💾 Cached to database (24h TTL)`);
    }

    // ── Cache to memory (ephemeral, 5min TTL) ─────────────────────────────────
    memoryCache.set(cacheKey, { skeleton, styles: tokens, timestamp: Date.now() });

    const sizeKb = (JSON.stringify(skeleton).length / 1024).toFixed(1);
    logger.info(`[Ingester] ✅ Ingested ${fileKey} — skeleton: ${sizeKb} KB`);

    return skeleton;
}
