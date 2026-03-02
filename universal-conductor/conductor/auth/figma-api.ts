/**
 * Figma API integration routes
 *
 * Uses the ported Figma MCP modules for optimized data fetching and caching.
 * See: docs/figma_mcp_integration_guide.md
 */

import { Router, Request, Response } from "express";
import { requireAuth } from "./middleware.js";
import { getFigmaToken } from "./figma-routes.js";
import { FigmaService } from "../../context-layer/figma-modules/services/figma.js";
import { simplifyRawFigmaObject, layoutOnly } from "../../context-layer/figma-modules/extractors/index.js";
import { ingestFigmaFile } from "../figma-ingester.js";
import { FigmaCacheService } from "./figma-cache-service.js";

// Production-aware logging helper
const isProduction = process.env.NODE_ENV === 'production';
const devLog = (msg: string) => !isProduction && console.log(msg);

const router = Router();
const cacheService = new FigmaCacheService();

interface FigmaFrame {
    id: string;
    name: string;
    page: string;
    thumbnail?: string;
}

/**
 * GET /api/figma/frames/:fileKey
 * Fetch frames from a Figma file using MCP modules
 */
router.get('/frames/:fileKey', requireAuth, getFigmaToken, async (req: Request, res: Response) => {
    const fileKey = req.params.fileKey as string;
    const figmaToken = (req as any).figmaToken;
    const userId = (req as any).user?.id;

    if (!fileKey) {
        return res.status(400).json({ error: 'File key is required' });
    }

    if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
    }

    try {
        // Check database cache first (using userId as projectId for import operations)
        const cached = await cacheService.get(userId, fileKey, 'framelist');

        if (cached) {
            devLog(`[Figma API] Using cached structure for ${fileKey}`);
            return res.json({ ...cached, cached: true });
        }

        devLog(`[Figma API] Fetching fresh structure for ${fileKey}`);

        // Create FigmaService with OAuth token
        const figmaService = new FigmaService({
            figmaApiKey: '',
            figmaOAuthToken: figmaToken,
            useOAuth: true
        });

        // Fetch file structure at depth 2 (breadth-first)
        // This is fast and gives us frame list without deep details
        const rawData = await figmaService.getRawFile(fileKey, 2);

        // Simplify using layout-only extractor (fast, minimal data)
        const simplified = simplifyRawFigmaObject(rawData, layoutOnly, {
            maxDepth: 2
        });

        // Extract frames from simplified structure
        const frames: FigmaFrame[] = [];

        if (simplified.nodes) {
            for (const page of simplified.nodes) {
                if (page.children) {
                    for (const node of page.children) {
                        // Figma frames are typically FRAME or COMPONENT
                        if (node.type === 'FRAME' || node.type === 'COMPONENT') {
                            frames.push({
                                id: node.id,
                                name: node.name,
                                page: page.name || 'Page',
                                thumbnail: undefined // Can be fetched separately if needed
                            });
                        }
                    }
                }
            }
        }

        const result = {
            fileKey,
            fileName: simplified.name,
            frames,
            totalFrames: frames.length,
            cached: false
        };

        // Cache to database (using userId as projectId)
        await cacheService.set(userId, fileKey, 'framelist', result);

        // Kick off full depth-3 ingestion in the background so the skeleton
        // is ready by the time the user picks frames and hits "Build".
        // Non-blocking — modal response is returned immediately.
        ingestFigmaFile(fileKey, undefined, figmaToken).catch((err) => {
            console.warn(`[Figma API] Background ingestion failed for ${fileKey}:`, err.message);
        });

        res.json(result);

    } catch (error: any) {
        console.error('Error fetching Figma frames:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * GET /api/figma/file/:fileKey
 * Fetch complete simplified Figma file data using MCP modules
 */
router.get('/file/:fileKey', requireAuth, getFigmaToken, async (req: Request, res: Response) => {
    const fileKey = req.params.fileKey as string;
    const figmaToken = (req as any).figmaToken;
    const userId = (req as any).user?.id;

    if (!fileKey) {
        return res.status(400).json({ error: 'File key is required' });
    }

    if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
    }

    try {
        // Check database cache first
        const cached = await cacheService.get(userId, fileKey, 'skeleton');

        if (cached) {
            devLog(`[Figma API] Using cached full data for ${fileKey}`);
            return res.json({ ...cached, cached: true });
        }

        devLog(`[Figma API] Fetching fresh full data for ${fileKey}`);

        // Create FigmaService with OAuth token
        const figmaService = new FigmaService({
            figmaApiKey: '',
            figmaOAuthToken: figmaToken,
            useOAuth: true
        });

        // Fetch complete file structure
        const rawData = await figmaService.getRawFile(fileKey);

        // Simplify with all extractors for complete data
        const simplified = simplifyRawFigmaObject(rawData, [
            // Use all extractors from MCP
        ]);

        const result = {
            fileKey,
            data: simplified,
            cached: false
        };

        // Cache to database
        await cacheService.set(userId, fileKey, 'skeleton', result);

        res.json(result);

    } catch (error: any) {
        console.error('Error fetching Figma file:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * GET /api/figma/node/:fileKey/:nodeId
 * Fetch a specific node with full details using MCP modules
 */
router.get('/node/:fileKey/:nodeId', requireAuth, getFigmaToken, async (req: Request, res: Response) => {
    const fileKey = req.params.fileKey as string;
    const nodeId = req.params.nodeId as string;
    const figmaToken = (req as any).figmaToken;
    const userId = (req as any).user?.id;

    if (!fileKey || !nodeId) {
        return res.status(400).json({ error: 'File key and node ID are required' });
    }

    if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
    }

    try {
        // Check database cache first
        const cached = await cacheService.get(userId, fileKey, 'frame', nodeId);

        if (cached) {
            devLog(`[Figma API] Using cached node data for ${nodeId}`);
            return res.json({ ...cached, cached: true });
        }

        devLog(`[Figma API] Fetching fresh node data for ${nodeId}`);

        // Create FigmaService with OAuth token
        const figmaService = new FigmaService({
            figmaApiKey: '',
            figmaOAuthToken: figmaToken,
            useOAuth: true
        });

        // Fetch specific node (deep)
        const rawData = await figmaService.getRawNode(fileKey, nodeId);

        // Simplify with all extractors
        const simplified = simplifyRawFigmaObject(rawData, [
            // Use all extractors
        ]);

        const result = {
            fileKey,
            nodeId,
            data: simplified,
            cached: false
        };

        // Cache to database
        await cacheService.set(userId, fileKey, 'frame', result, nodeId);

        res.json(result);

    } catch (error: any) {
        console.error('Error fetching Figma node:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

/**
 * DELETE /api/figma/cache/:fileKey
 * Clear database cache for a specific file
 */
router.delete('/cache/:fileKey', requireAuth, async (req: Request, res: Response) => {
    const fileKey = req.params.fileKey as string;
    const userId = (req as any).user?.id;

    if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
    }

    try {
        // Invalidate all cache entries for this fileKey (using userId as projectId)
        await cacheService.invalidate(userId, fileKey);

        res.json({ success: true, message: 'Cache cleared successfully' });
    } catch (error: any) {
        console.error('Error clearing cache:', error);
        res.status(500).json({
            error: 'Failed to clear cache',
            message: error.message
        });
    }
});

export default router;
