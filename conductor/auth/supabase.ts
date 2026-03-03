/**
 * Supabase Client Configuration
 *
 * Provides a configured Supabase client for server-side operations.
 * Uses the service_role key for admin operations (bypassing RLS).
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
        'Missing Supabase environment variables. Please set SUPABASE_URL and SUPABASE_SERVICE_KEY'
    );
}

// Startup diagnostics — helps detect whitespace corruption or wrong key
console.log('[supabase] URL:', supabaseUrl);
console.log('[supabase] SERVICE_KEY length:', supabaseServiceKey.length, '| prefix:', supabaseServiceKey.substring(0, 20), '| suffix:', supabaseServiceKey.slice(-10));

/**
 * Supabase client with service role access
 * Can bypass Row Level Security (RLS) - use carefully!
 */
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

/**
 * Database types (will be auto-generated later with Supabase CLI)
 */
export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string;
                    email: string;
                    name: string | null;
                    avatar_url: string | null;
                    figma_connected: boolean;
                    figma_token: string | null;
                    subscription_tier: 'free' | 'builder' | 'pro';
                    credits_remaining: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id: string;
                    email: string;
                    name?: string | null;
                    avatar_url?: string | null;
                    figma_connected?: boolean;
                    figma_token?: string | null;
                    subscription_tier?: 'free' | 'builder' | 'pro';
                    credits_remaining?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    email?: string;
                    name?: string | null;
                    avatar_url?: string | null;
                    figma_connected?: boolean;
                    figma_token?: string | null;
                    subscription_tier?: 'free' | 'builder' | 'pro';
                    credits_remaining?: number;
                    created_at?: string;
                    updated_at?: string;
                };
            };
        };
    };
}
