/**
 * Agent Session Service
 *
 * Persists agent conversation history to Supabase database.
 * Allows agents to remember conversation context across server restarts.
 */

import { supabase } from './supabase.js';
import { BaseMessage } from '@langchain/core/messages';

export class AgentSessionService {
    /**
     * Save agent conversation history to database.
     * Uses upsert to update existing sessions or create new ones.
     */
    async saveSession(projectId: string, sessionId: string, messages: BaseMessage[]): Promise<void> {
        try {
            // Convert BaseMessage objects to plain JSON for storage
            const messagesJson = messages.map(msg => ({
                type: msg._getType(),
                content: msg.content,
                additional_kwargs: msg.additional_kwargs,
                response_metadata: msg.response_metadata
            }));

            const { error } = await supabase
                .from('agent_sessions')
                .upsert({
                    project_id: projectId,
                    session_id: sessionId,
                    messages: messagesJson,
                    updated_at: new Date().toISOString()
                }, {
                    onConflict: 'session_id'
                });

            if (error) {
                console.error('Failed to save agent session:', error);
                throw error;
            }
        } catch (err) {
            console.error('Error saving agent session:', err);
            // Don't throw - allow generation to continue even if persistence fails
        }
    }

    /**
     * Load agent conversation history from database.
     * Returns null if session not found.
     */
    async loadSession(sessionId: string): Promise<any[] | null> {
        try {
            const { data, error } = await supabase
                .from('agent_sessions')
                .select('messages')
                .eq('session_id', sessionId)
                .single();

            if (error) {
                if (error.code === 'PGRST116') {
                    // Session not found - this is normal for new sessions
                    return null;
                }
                console.error('Error loading agent session:', error);
                return null;
            }

            if (!data || !data.messages) {
                return null;
            }

            // Parse JSON messages back to BaseMessage format
            // The actual BaseMessage reconstruction will happen in agent.ts
            return data.messages;
        } catch (err) {
            console.error('Error loading agent session:', err);
            return null;
        }
    }

    /**
     * Delete agent session from database.
     * Used when clearing conversation history.
     */
    async deleteSession(sessionId: string): Promise<void> {
        try {
            const { error } = await supabase
                .from('agent_sessions')
                .delete()
                .eq('session_id', sessionId);

            if (error) {
                console.error('Failed to delete agent session:', error);
            }
        } catch (err) {
            console.error('Error deleting agent session:', err);
        }
    }
}
