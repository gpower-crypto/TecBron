/**
 * Log Persistence Service
 *
 * Handles database persistence for agent logs with 30-day retention.
 * Provides hybrid approach: filesystem (fast, ephemeral) + database (persistent, queryable)
 */

import { supabase } from '../auth/supabase.js';
import { LogLevel } from './logger.js';

export interface LogEntry {
    projectId: string;
    sessionId: string;
    generationId?: string;
    level: LogLevel;
    message: string;
    data?: any;
}

export interface LogQuery {
    projectId?: string;
    sessionId?: string;
    generationId?: string;
    level?: LogLevel;
    startTime?: Date;
    endTime?: Date;
    limit?: number;
}

export class LogPersistenceService {
    /**
     * Save a log entry to the database
     */
    async saveLog(entry: LogEntry): Promise<void> {
        try {
            const { error } = await supabase
                .from('generation_logs')
                .insert({
                    project_id: entry.projectId,
                    session_id: entry.sessionId,
                    generation_id: entry.generationId || null,
                    level: entry.level,
                    message: entry.message,
                    data: entry.data || null
                });

            if (error) {
                console.error('Failed to persist log to database:', error);
            }
        } catch (err: any) {
            // Non-fatal - don't crash if database logging fails
            console.error('Log persistence error:', err.message);
        }
    }

    /**
     * Save multiple log entries in a batch (more efficient)
     */
    async saveLogs(entries: LogEntry[]): Promise<void> {
        if (entries.length === 0) return;

        try {
            const { error } = await supabase
                .from('generation_logs')
                .insert(entries.map(entry => ({
                    project_id: entry.projectId,
                    session_id: entry.sessionId,
                    generation_id: entry.generationId || null,
                    level: entry.level,
                    message: entry.message,
                    data: entry.data || null
                })));

            if (error) {
                console.error('Failed to persist logs batch to database:', error);
            }
        } catch (err: any) {
            console.error('Batch log persistence error:', err.message);
        }
    }

    /**
     * Query logs from the database
     */
    async getLogs(query: LogQuery): Promise<any[]> {
        try {
            let dbQuery = supabase
                .from('generation_logs')
                .select('*')
                .order('created_at', { ascending: false });

            if (query.projectId) {
                dbQuery = dbQuery.eq('project_id', query.projectId);
            }

            if (query.sessionId) {
                dbQuery = dbQuery.eq('session_id', query.sessionId);
            }

            if (query.generationId) {
                dbQuery = dbQuery.eq('generation_id', query.generationId);
            }

            if (query.level) {
                dbQuery = dbQuery.eq('level', query.level);
            }

            if (query.startTime) {
                dbQuery = dbQuery.gte('created_at', query.startTime.toISOString());
            }

            if (query.endTime) {
                dbQuery = dbQuery.lte('created_at', query.endTime.toISOString());
            }

            if (query.limit) {
                dbQuery = dbQuery.limit(query.limit);
            }

            const { data, error } = await dbQuery;

            if (error) {
                console.error('Failed to query logs from database:', error);
                return [];
            }

            return data || [];
        } catch (err: any) {
            console.error('Log query error:', err.message);
            return [];
        }
    }

    /**
     * Get agent journey data for a session (structured logs for analysis)
     */
    async getJourneyData(sessionId: string): Promise<any[]> {
        try {
            const { data, error } = await supabase
                .from('generation_logs')
                .select('*')
                .eq('session_id', sessionId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Failed to query journey data:', error);
                return [];
            }

            return data || [];
        } catch (err: any) {
            console.error('Journey query error:', err.message);
            return [];
        }
    }

    /**
     * Manually trigger cleanup of expired logs (normally runs via cron)
     */
    async cleanupExpiredLogs(): Promise<number> {
        try {
            const { data, error } = await supabase.rpc('cleanup_expired_logs');

            if (error) {
                console.error('Failed to cleanup expired logs:', error);
                return 0;
            }

            return data || 0;
        } catch (err: any) {
            console.error('Log cleanup error:', err.message);
            return 0;
        }
    }

    /**
     * Get log statistics for a project
     */
    async getLogStats(projectId: string): Promise<{ total: number; byLevel: Record<string, number> }> {
        try {
            const { data, error } = await supabase
                .from('generation_logs')
                .select('level')
                .eq('project_id', projectId);

            if (error) {
                console.error('Failed to get log stats:', error);
                return { total: 0, byLevel: {} };
            }

            const byLevel: Record<string, number> = {};
            data?.forEach((log: any) => {
                byLevel[log.level] = (byLevel[log.level] || 0) + 1;
            });

            return {
                total: data?.length || 0,
                byLevel
            };
        } catch (err: any) {
            console.error('Log stats error:', err.message);
            return { total: 0, byLevel: {} };
        }
    }
}
