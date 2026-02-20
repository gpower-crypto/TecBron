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
import fs from "fs";
import path from "path";

const router = Router();

interface FigmaFrame {
    id: string;
    name: string;
    page: string;
    thumbnail?: string;
}

// Cache directory for Figma data
const CACHE_DIR = path.join(process.cwd(), 'cache', 'figma');

// Ensure cache directory exists
if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
}

/**
 * Get cache file path for a file key
 */
function getCachePath(fileKey: string, type: 'structure' | 'full'): string {
    return path.join(CACHE_DIR, `${fileKey}-${type}.json`);
}

/**
 * Check if cache is valid (less than 1 hour old)
 */
function isCacheValid(cachePath: string): boolean {
    if (!fs.existsSync(cachePath)) return false;

    const stats = fs.statSync(cachePath);
    const age = Date.now() - stats.mtimeMs;
    const maxAge = 60 * 60 * 1000; // 1 hour

    return age < maxAge;
}

/**
 * GET /api/figma/frames/:fileKey
 * Fetch frames from a Figma file using MCP modules
 */
router.get('/frames/:fileKey', requireAuth, getFigmaToken, async (req: Request, res: Response) => {
    const { fileKey } = req.params;
    const figmaToken = (req as any).figmaToken;

    if (!fileKey) {
        return res.status(400).json({ error: 'File key is required' });
    }

    try {
        const cachePath = getCachePath(fileKey, 'structure');

        // Check cache first
        if (isCacheValid(cachePath)) {
            console.log(`[Figma API] Using cached structure for ${fileKey}`);
            const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
            return res.json(cached);
        }

        console.log(`[Figma API] Fetching fresh structure for ${fileKey}`);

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

        // Cache the result
        fs.writeFileSync(cachePath, JSON.stringify(result, null, 2));

        // Kick off full depth-3 ingestion in the background so the skeleton
        // is ready by the time the user picks frames and hits "Build".
        // Non-blocking — modal response is returned immediately.
        ingestFigmaFile(fileKey, figmaToken).catch((err) => {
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
    const { fileKey } = req.params;
    const figmaToken = (req as any).figmaToken;

    if (!fileKey) {
        return res.status(400).json({ error: 'File key is required' });
    }

    try {
        const cachePath = getCachePath(fileKey, 'full');

        // Check cache first
        if (isCacheValid(cachePath)) {
            console.log(`[Figma API] Using cached full data for ${fileKey}`);
            const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
            return res.json(cached);
        }

        console.log(`[Figma API] Fetching fresh full data for ${fileKey}`);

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

        // Cache the result
        fs.writeFileSync(cachePath, JSON.stringify(result, null, 2));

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
    const { fileKey, nodeId } = req.params;
    const figmaToken = (req as any).figmaToken;

    if (!fileKey || !nodeId) {
        return res.status(400).json({ error: 'File key and node ID are required' });
    }

    try {
        const cachePath = path.join(CACHE_DIR, `${fileKey}-node-${nodeId}.json`);

        // Check cache first
        if (isCacheValid(cachePath)) {
            console.log(`[Figma API] Using cached node data for ${nodeId}`);
            const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
            return res.json(cached);
        }

        console.log(`[Figma API] Fetching fresh node data for ${nodeId}`);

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

        // Cache the result
        fs.writeFileSync(cachePath, JSON.stringify(result, null, 2));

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
 * Clear cache for a specific file
 */
router.delete('/cache/:fileKey', requireAuth, (req: Request, res: Response) => {
    const { fileKey } = req.params;

    try {
        const patterns = [
            getCachePath(fileKey, 'structure'),
            getCachePath(fileKey, 'full'),
            path.join(CACHE_DIR, `${fileKey}-node-*.json`)
        ];

        let deleted = 0;
        for (const pattern of patterns) {
            if (pattern.includes('*')) {
                // Handle wildcard patterns
                const dir = path.dirname(pattern);
                const prefix = path.basename(pattern).replace('*', '');
                const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix));
                for (const file of files) {
                    fs.unlinkSync(path.join(dir, file));
                    deleted++;
                }
            } else if (fs.existsSync(pattern)) {
                fs.unlinkSync(pattern);
                deleted++;
            }
        }

        res.json({ success: true, filesDeleted: deleted });
    } catch (error: any) {
        console.error('Error clearing cache:', error);
        res.status(500).json({
            error: 'Failed to clear cache',
            message: error.message
        });
    }
});

export default router;
