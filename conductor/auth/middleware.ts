/**
 * Authentication Middleware
 *
 * Verifies JWT tokens and attaches user information to requests.
 */

import { Request, Response, NextFunction } from 'express';
import { supabase } from './supabase.js';

// Extend Express Request type to include user
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
                name?: string;
            };
        }
    }
}

/**
 * Middleware to verify JWT token and attach user to request
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'Missing or invalid authorization header'
            });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token with Supabase
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            console.error('[requireAuth] Token verification failed:', error?.message || 'user is null', '| token prefix:', token.substring(0, 20));
            return res.status(401).json({
                error: 'Invalid or expired token'
            });
        }

        // Get user profile from database
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('id, email, name')
            .eq('id', user.id)
            .single();

        if (profileError) {
            console.error('Error fetching user profile:', profileError);
            return res.status(500).json({
                error: 'Failed to fetch user profile'
            });
        }

        // Attach user to request
        req.user = {
            id: profile.id,
            email: profile.email,
            name: profile.name || undefined
        };

        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({
            error: 'Authentication failed'
        });
    }
}

/**
 * Optional auth middleware - doesn't fail if user is not authenticated
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(); // Continue without user
        }

        const token = authHeader.substring(7);
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (!error && user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('id, email, name')
                .eq('id', user.id)
                .single();

            if (profile) {
                req.user = {
                    id: profile.id,
                    email: profile.email,
                    name: profile.name || undefined
                };
            }
        }

        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error);
        next(); // Continue without user
    }
}
