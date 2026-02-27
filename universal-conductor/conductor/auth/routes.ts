/**
 * Authentication Routes
 *
 * Handles user authentication operations:
 * - Sign up
 * - Sign in
 * - Sign out
 * - Password reset
 * - Email verification
 * - Get current user
 */

import { Router } from 'express';
import { supabase } from './supabase.js';
import { requireAuth } from './middleware.js';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

/**
 * POST /auth/signup
 * Create a new user account
 */
router.post('/signup', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            });
        }

        // Create user in Supabase Auth
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    name: name || email.split('@')[0]
                }
            }
        });

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        if (!data.user) {
            return res.status(500).json({
                error: 'Failed to create user'
            });
        }

        // Create profile in database
        const { error: profileError } = await supabase
            .from('profiles')
            .insert({
                id: data.user.id,
                email: data.user.email!,
                name: name || email.split('@')[0],
                subscription_tier: 'free',
                credits_remaining: 2 // Free tier gets 2 generations
            });

        if (profileError) {
            console.error('Error creating profile:', profileError);
            // User is created but profile failed - they can still login
        }

        res.status(201).json({
            user: {
                id: data.user.id,
                email: data.user.email,
                name: name || email.split('@')[0]
            },
            session: data.session,
            message: 'Account created successfully. Please check your email to verify your account.'
        });
    } catch (error: any) {
        console.error('Signup error:', error);
        res.status(500).json({
            error: 'Failed to create account'
        });
    }
});

/**
 * POST /auth/login
 * Sign in with email and password
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            });
        }

        // Sign in with Supabase
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        if (!data.user || !data.session) {
            return res.status(500).json({
                error: 'Failed to sign in'
            });
        }

        // Get user profile
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();

        res.json({
            user: {
                id: data.user.id,
                email: data.user.email,
                name: profile?.name || data.user.email?.split('@')[0],
                avatar: profile?.avatar_url,
                subscription: profile?.subscription_tier || 'free',
                credits: profile?.credits_remaining || 0
            },
            session: {
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token,
                expires_at: data.session.expires_at
            }
        });
    } catch (error: any) {
        console.error('Login error:', error);
        res.status(500).json({
            error: 'Failed to sign in'
        });
    }
});

/**
 * POST /auth/logout
 * Sign out current user
 */
router.post('/logout', requireAuth, async (req, res) => {
    try {
        // Get token from header
        const token = req.headers.authorization?.substring(7);

        if (token) {
            // Sign out from Supabase
            await supabase.auth.signOut();
        }

        res.json({
            message: 'Signed out successfully'
        });
    } catch (error: any) {
        console.error('Logout error:', error);
        res.status(500).json({
            error: 'Failed to sign out'
        });
    }
});

/**
 * GET /auth/me
 * Get current authenticated user
 */
router.get('/me', requireAuth, async (req, res) => {
    try {
        const userId = req.user!.id;

        // Get full user profile
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error || !profile) {
            return res.status(404).json({
                error: 'User profile not found'
            });
        }

        res.json({
            user: {
                id: profile.id,
                email: profile.email,
                name: profile.name,
                avatar: profile.avatar_url,
                subscription: profile.subscription_tier,
                credits: profile.credits_remaining,
                figmaConnected: profile.figma_connected,
                createdAt: profile.created_at
            }
        });
    } catch (error: any) {
        console.error('Get user error:', error);
        res.status(500).json({
            error: 'Failed to fetch user'
        });
    }
});

/**
 * POST /auth/reset-password
 * Request password reset email
 */
router.post('/reset-password', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                error: 'Email is required'
            });
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password`
        });

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.json({
            message: 'Password reset email sent. Please check your inbox.'
        });
    } catch (error: any) {
        console.error('Password reset error:', error);
        res.status(500).json({
            error: 'Failed to send password reset email'
        });
    }
});

/**
 * POST /auth/update-password
 * Update user password
 */
router.post('/update-password', requireAuth, async (req, res) => {
    try {
        const { password } = req.body;

        if (!password || password.length < 6) {
            return res.status(400).json({
                error: 'Password must be at least 6 characters'
            });
        }

        const { error } = await supabase.auth.updateUser({
            password
        });

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.json({
            message: 'Password updated successfully'
        });
    } catch (error: any) {
        console.error('Update password error:', error);
        res.status(500).json({
            error: 'Failed to update password'
        });
    }
});

/**
 * PUT /auth/profile
 * Update user profile
 */
router.put('/profile', requireAuth, async (req, res) => {
    try {
        const userId = req.user!.id;
        const { name, avatar_url } = req.body;

        const updates: any = {
            updated_at: new Date().toISOString()
        };

        if (name !== undefined) updates.name = name;
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId)
            .select()
            .single();

        if (error) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.json({
            user: {
                id: data.id,
                email: data.email,
                name: data.name,
                avatar: data.avatar_url
            }
        });
    } catch (error: any) {
        console.error('Update profile error:', error);
        res.status(500).json({
            error: 'Failed to update profile'
        });
    }
});

/**
 * DELETE /auth/account
 * Delete user account and all associated data
 */
router.delete('/account', requireAuth, async (req, res) => {
    try {
        const userId = req.user!.id;

        // Get all user projects to delete their workspaces
        const { data: projects } = await supabase
            .from('projects')
            .select('id')
            .eq('user_id', userId);

        // Delete workspace directories from filesystem
        if (projects && projects.length > 0) {
            const workspacesDir = process.env.WORKSPACES_DIR
                ? path.resolve(process.env.WORKSPACES_DIR)
                : path.resolve(process.cwd(), 'workspaces');

            for (const project of projects) {
                const workspaceDir = path.join(workspacesDir, project.id);
                if (fs.existsSync(workspaceDir)) {
                    try {
                        fs.rmSync(workspaceDir, { recursive: true, force: true });
                        console.log(`Deleted workspace for project ${project.id}`);
                    } catch (err) {
                        console.error(`Failed to delete workspace ${project.id}:`, err);
                        // Continue with other deletions
                    }
                }
            }
        }

        // Delete all user data in order (respecting foreign key constraints)
        // 1. Delete agent sessions
        await supabase.from('agent_sessions').delete().eq('project_id', userId);

        // 2. Delete figma cache entries
        await supabase.from('figma_cache').delete().eq('project_id', userId);

        // 3. Delete session logs (if they exist)
        await supabase.from('session_logs').delete().eq('project_id', userId);

        // 4. Delete generations
        await supabase.from('generations').delete().eq('user_id', userId);

        // 5. Delete projects
        await supabase.from('projects').delete().eq('user_id', userId);

        // 6. Delete profile
        const { error: profileError } = await supabase
            .from('profiles')
            .delete()
            .eq('id', userId);

        if (profileError) {
            console.error('Error deleting profile:', profileError);
            return res.status(500).json({
                error: 'Failed to delete profile data'
            });
        }

        // 7. Delete auth user (this should cascade delete any remaining auth-related data)
        const { error: authError } = await supabase.auth.admin.deleteUser(userId);

        if (authError) {
            console.error('Error deleting auth user:', authError);
            return res.status(500).json({
                error: 'Failed to delete authentication account'
            });
        }

        res.json({
            message: 'Account deleted successfully'
        });
    } catch (error: any) {
        console.error('Delete account error:', error);
        res.status(500).json({
            error: 'Failed to delete account'
        });
    }
});

export default router;
