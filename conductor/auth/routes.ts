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

        if (!process.env.FRONTEND_URL) {
            return res.status(500).json({
                error: 'Server configuration error: FRONTEND_URL not set'
            });
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${process.env.FRONTEND_URL}/reset-password`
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

        // Validate name if provided
        if (name !== undefined) {
            const trimmedName = name.trim();

            if (!trimmedName) {
                return res.status(400).json({
                    error: 'Display name cannot be empty'
                });
            }

            if (trimmedName.length < 2) {
                return res.status(400).json({
                    error: 'Display name must be at least 2 characters'
                });
            }

            if (trimmedName.length > 50) {
                return res.status(400).json({
                    error: 'Display name must be less than 50 characters'
                });
            }

            // Must contain at least one letter or number (not just special characters)
            if (!/[a-zA-Z0-9]/.test(trimmedName)) {
                return res.status(400).json({
                    error: 'Display name must contain at least one letter or number'
                });
            }
        }

        const updates: any = {
            updated_at: new Date().toISOString()
        };

        if (name !== undefined) updates.name = name.trim();
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        // Update profiles table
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

        // Also update auth user metadata so session reflects the new name
        const metadataUpdates: any = {};
        if (name !== undefined) metadataUpdates.name = name.trim();
        if (avatar_url !== undefined) metadataUpdates.avatar_url = avatar_url;

        if (Object.keys(metadataUpdates).length > 0) {
            const { error: authError } = await supabase.auth.admin.updateUserById(
                userId,
                { user_metadata: metadataUpdates }
            );

            if (authError) {
                console.error('Failed to update auth metadata:', authError);
                // Don't fail the request, just log the error
            }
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
 * Soft delete user account with Stripe cleanup and analytics tracking
 */
router.delete('/account', requireAuth, async (req, res) => {
    try {
        const userId = req.user!.id;
        const Stripe = (await import('stripe')).default;
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
            apiVersion: '2026-01-28.clover'
        });

        console.log(`🗑️  Starting account deletion for user ${userId}`);

        // 1. Get user profile and statistics for deletion record
        const { data: profile } = await supabase
            .from('profiles')
            .select('email, subscription_tier, stripe_customer_id, created_at')
            .eq('id', userId)
            .single();

        if (!profile) {
            return res.status(404).json({ error: 'User profile not found' });
        }

        // 2. Get user statistics
        const { data: projects } = await supabase
            .from('projects')
            .select('id')
            .eq('user_id', userId)
            .is('deleted_at', null);

        const { data: generations } = await supabase
            .from('generations')
            .select('id')
            .eq('user_id', userId);

        const { data: usage } = await supabase
            .from('usage')
            .select('charged_amount_usd')
            .eq('user_id', userId);

        const totalSpent = usage?.reduce((sum, record) =>
            sum + (parseFloat(record.charged_amount_usd as any) || 0), 0) || 0;

        const accountAgeDays = profile.created_at
            ? Math.floor((Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24))
            : 0;

        // 3. Cancel Stripe subscription and delete customer
        let stripeSubCanceled = false;
        let stripeCustomerDeleted = false;
        let stripeSubscriptionId = null;

        if (profile.stripe_customer_id) {
            try {
                // Get active subscriptions
                const subscriptions = await stripe.subscriptions.list({
                    customer: profile.stripe_customer_id,
                    status: 'active',
                    limit: 1
                });

                // Cancel active subscription
                if (subscriptions.data.length > 0) {
                    const subscription = subscriptions.data[0];
                    stripeSubscriptionId = subscription.id;
                    await stripe.subscriptions.cancel(subscription.id);
                    stripeSubCanceled = true;
                    console.log(`✅ Canceled Stripe subscription: ${subscription.id}`);
                }

                // Delete Stripe customer
                await stripe.customers.del(profile.stripe_customer_id);
                stripeCustomerDeleted = true;
                console.log(`✅ Deleted Stripe customer: ${profile.stripe_customer_id}`);
            } catch (stripeError: any) {
                console.error('⚠️  Stripe cleanup error:', stripeError.message);
                // Continue with deletion even if Stripe cleanup fails
            }
        }

        // 4. Create deletion record for analytics
        const { error: deletionError } = await supabase
            .from('user_deletions')
            .insert({
                user_id: userId,
                email: profile.email,
                subscription_tier: profile.subscription_tier,
                stripe_customer_id: profile.stripe_customer_id,
                stripe_subscription_id: stripeSubscriptionId,
                total_projects: projects?.length || 0,
                total_generations: generations?.length || 0,
                total_spent: totalSpent,
                account_age_days: accountAgeDays,
                last_active_at: new Date(),
                deleted_by_user: true,
                stripe_subscription_canceled: stripeSubCanceled,
                stripe_customer_deleted: stripeCustomerDeleted
            });

        if (deletionError) {
            console.error('⚠️  Failed to create deletion record:', deletionError);
        } else {
            console.log('✅ Created user deletion record');
        }

        // 5. Soft delete projects (mark as deleted)
        if (projects && projects.length > 0) {
            await supabase
                .from('projects')
                .update({ deleted_at: new Date().toISOString() })
                .eq('user_id', userId)
                .is('deleted_at', null);

            console.log(`✅ Soft deleted ${projects.length} projects`);
        }

        // 6. Soft delete profile (mark as deleted)
        const { error: profileError } = await supabase
            .from('profiles')
            .update({
                deleted_at: new Date().toISOString(),
                stripe_customer_id: null // Clear Stripe reference
            })
            .eq('id', userId);

        if (profileError) {
            console.error('❌ Error soft-deleting profile:', profileError);
            return res.status(500).json({
                error: 'Failed to delete profile data'
            });
        }

        console.log('✅ Soft deleted user profile');

        // 7. Mark subscriptions as canceled
        if (profile.stripe_customer_id) {
            await supabase
                .from('subscriptions')
                .update({
                    status: 'canceled',
                    canceled_at: new Date().toISOString()
                })
                .eq('user_id', userId);
        }

        // 8. Delete auth user (hard delete - required for security)
        const { error: authError } = await supabase.auth.admin.deleteUser(userId);

        if (authError) {
            console.error('❌ Error deleting auth user:', authError);
            return res.status(500).json({
                error: 'Failed to delete authentication account'
            });
        }

        console.log('✅ Deleted auth user');
        console.log(`🗑️  Account deletion complete for ${profile.email}`);

        res.json({
            message: 'Account deleted successfully',
            details: {
                projects_deleted: projects?.length || 0,
                generations_deleted: generations?.length || 0,
                stripe_cleaned: stripeCustomerDeleted
            }
        });
    } catch (error: any) {
        console.error('❌ Delete account error:', error);
        res.status(500).json({
            error: 'Failed to delete account',
            details: error.message
        });
    }
});

export default router;
