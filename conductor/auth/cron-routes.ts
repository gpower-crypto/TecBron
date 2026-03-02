/**
 * Cron Job Routes
 *
 * Background tasks that run on a schedule (e.g., cleanup expired cache).
 * Can be triggered by Vercel Cron or Supabase scheduled functions.
 */

import { Router, Request, Response } from "express";
import { supabase } from "./supabase.js";
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// Workspace directory
const WORKSPACES_DIR = process.env.WORKSPACES_DIR
    ? path.resolve(process.env.WORKSPACES_DIR)
    : path.resolve(process.cwd(), 'workspaces');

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
 * GET /api/cron/cleanup-workspaces
 *
 * Cleanup old workspace directories (>24 hours old).
 * Should be called every 6 hours via:
 * - Vercel Cron: vercel.json
 * - Supabase pg_cron: SELECT cron.schedule(...)
 */
router.get('/cleanup-workspaces', async (req: Request, res: Response) => {
    try {
        if (!fs.existsSync(WORKSPACES_DIR)) {
            return res.json({
                success: true,
                deleted: 0,
                message: 'Workspaces directory does not exist',
                timestamp: new Date().toISOString()
            });
        }

        const workspaces = fs.readdirSync(WORKSPACES_DIR);
        const now = Date.now();
        const maxAgeHours = 24;
        let deleted = 0;
        const deletedIds: string[] = [];

        for (const wsId of workspaces) {
            const wsPath = path.join(WORKSPACES_DIR, wsId);

            // Skip if not a directory
            try {
                const stats = fs.statSync(wsPath);
                if (!stats.isDirectory()) continue;

                const ageMs = now - stats.mtimeMs;
                const ageHours = ageMs / (1000 * 60 * 60);

                // Delete if older than 24 hours
                if (ageHours > maxAgeHours) {
                    fs.rmSync(wsPath, { recursive: true, force: true });
                    deleted++;
                    deletedIds.push(wsId);
                    console.log(`[Cron] Deleted old workspace: ${wsId} (age: ${ageHours.toFixed(1)}h)`);
                }
            } catch (err) {
                console.error(`[Cron] Error processing workspace ${wsId}:`, err);
                // Continue with next workspace
            }
        }

        console.log(`[Cron] Workspace cleanup completed: ${deleted} deleted out of ${workspaces.length} total`);

        res.json({
            success: true,
            deleted,
            total: workspaces.length,
            deletedIds,
            message: `Cleaned up ${deleted} old workspace(s)`,
            timestamp: new Date().toISOString()
        });

    } catch (error: any) {
        console.error('[Cron] Workspace cleanup error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/cron/cleanup-logs
 *
 * Cleanup orphaned log files (>1 hour old) from server crashes.
 * Should be called every 6 hours via:
 * - Vercel Cron: vercel.json
 * - Supabase pg_cron: SELECT cron.schedule(...)
 */
router.get('/cleanup-logs', async (req: Request, res: Response) => {
    try {
        const logsDir = path.resolve(process.cwd(), 'logs');

        if (!fs.existsSync(logsDir)) {
            return res.json({
                success: true,
                deleted: 0,
                message: 'Logs directory does not exist',
                timestamp: new Date().toISOString()
            });
        }

        const logFiles = fs.readdirSync(logsDir);
        const now = Date.now();
        const maxAgeHours = 1; // Delete logs older than 1 hour
        let deleted = 0;
        const deletedFiles: string[] = [];

        for (const fileName of logFiles) {
            // Only process .log files
            if (!fileName.endsWith('.log')) continue;

            const filePath = path.join(logsDir, fileName);

            try {
                const stats = fs.statSync(filePath);
                if (!stats.isFile()) continue;

                const ageMs = now - stats.mtimeMs;
                const ageHours = ageMs / (1000 * 60 * 60);

                // Delete if older than 1 hour
                if (ageHours > maxAgeHours) {
                    fs.unlinkSync(filePath);
                    deleted++;
                    deletedFiles.push(fileName);
                    console.log(`[Cron] Deleted old log file: ${fileName} (age: ${ageHours.toFixed(1)}h)`);
                }
            } catch (err) {
                console.error(`[Cron] Error processing log file ${fileName}:`, err);
                // Continue with next file
            }
        }

        console.log(`[Cron] Log cleanup completed: ${deleted} deleted out of ${logFiles.length} total`);

        res.json({
            success: true,
            deleted,
            total: logFiles.length,
            deletedFiles,
            message: `Cleaned up ${deleted} old log file(s)`,
            timestamp: new Date().toISOString()
        });

    } catch (error: any) {
        console.error('[Cron] Log cleanup error:', error);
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
