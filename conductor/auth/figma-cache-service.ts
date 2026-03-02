/**
 * Figma Cache Service
 *
 * Database-backed caching for Figma data with automatic 24-hour TTL.
 * All cache expires after 24 hours regardless of project status.
 */

import { supabase } from './supabase.js';

type CacheType = 'skeleton' | 'frame' | 'styles' | 'framelist';

export class FigmaCacheService {
    /**
     * Get cached Figma data
     * Returns null if cache miss or expired
     */
    async get(
        projectId: string,
        fileKey: string,
        type: CacheType,
        nodeId?: string
    ): Promise<any | null> {
        const { data, error } = await supabase
            .from('figma_cache')
            .select('data, expires_at')
            .eq('project_id', projectId)
            .eq('file_key', fileKey)
            .eq('cache_type', type)
            .eq('node_id', nodeId || null)
            .gt('expires_at', new Date().toISOString())
            .single();

        if (error || !data) {
            return null;
        }

        return data.data;
    }

    /**
     * Set cached Figma data
     * Automatically expires after 24 hours
     */
    async set(
        projectId: string,
        fileKey: string,
        type: CacheType,
        data: any,
        nodeId?: string
    ): Promise<void> {
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        const { error } = await supabase
            .from('figma_cache')
            .upsert({
                project_id: projectId,
                file_key: fileKey,
                cache_type: type,
                node_id: nodeId || null,
                data,
                expires_at: expiresAt,
                created_at: new Date().toISOString()
            }, {
                onConflict: 'project_id,file_key,cache_type,node_id'
            });

        if (error) {
            console.error('Failed to cache Figma data:', error);
        }
    }

    /**
     * Invalidate cache for a project (force refresh)
     */
    async invalidate(projectId: string, fileKey?: string, type?: CacheType): Promise<void> {
        let query = supabase
            .from('figma_cache')
            .delete()
            .eq('project_id', projectId);

        if (fileKey) {
            query = query.eq('file_key', fileKey);
        }

        if (type) {
            query = query.eq('cache_type', type);
        }

        const { error } = await query;

        if (error) {
            console.error('Failed to invalidate Figma cache:', error);
        }
    }

    /**
     * Check if cache exists and is valid
     */
    async exists(
        projectId: string,
        fileKey: string,
        type: CacheType,
        nodeId?: string
    ): Promise<boolean> {
        const { count, error } = await supabase
            .from('figma_cache')
            .select('id', { count: 'exact', head: true })
            .eq('project_id', projectId)
            .eq('file_key', fileKey)
            .eq('cache_type', type)
            .eq('node_id', nodeId || null)
            .gt('expires_at', new Date().toISOString());

        return !error && (count ?? 0) > 0;
    }
}
