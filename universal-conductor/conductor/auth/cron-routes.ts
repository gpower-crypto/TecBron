/**
 * Cron Job Routes
 *
 * Background tasks that run on a schedule (e.g., cleanup expired cache).
 * Can be triggered by Vercel Cron or Supabase scheduled functions.
 */

import { Router, Request, Response } from "express";
import { supabase } from "./supabase.js";

const router = Router();

/**
 * GET /api/cron/cleanup-figma-cache
 *
 * Cleanup expired Figma cache entries.
 * Should be called daily (e.g., 3 AM UTC) via:
 * - Vercel Cron: vercel.json
 * - Supabase pg_cron: SELECT cron.schedule(...)
 */
router.get('/cleanup-figma-cache', async (req: Request, res: Response) => {
    try {
        // Call the cleanup function
        const { data, error } = await supabase.rpc('cleanup_expired_figma_cache');

        if (error) {
            console.error('[Cron] Figma cache cleanup failed:', error);
            return res.status(500).json({
                success: false,
                error: error.message
            });
        }

        console.log('[Cron] Figma cache cleanup completed successfully');

        res.json({
            success: true,
            message: 'Expired Figma cache cleaned up',
            timestamp: new Date().toISOString()
        });

    } catch (error: any) {
        console.error('[Cron] Unexpected error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/cron/health
 *
 * Health check endpoint for cron jobs
 */
router.get('/health', (req: Request, res: Response) => {
    res.json({
        status: 'ok',
        service: 'cron',
        timestamp: new Date().toISOString()
    });
});

export default router;
