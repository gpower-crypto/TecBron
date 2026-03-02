/**
 * Figma OAuth Routes
 *
 * Handles Figma OAuth flow and stores tokens in Supabase user profiles.
 */

import express from 'express';
import crypto from 'crypto';
import { supabase } from './supabase.js';
import { requireAuth } from './middleware.js';
import { encrypt, decrypt } from '../utils/encryption.js';

const router = express.Router();

// In-memory OAuth state store (for CSRF protection)
const oauthStates = new Map<string, { createdAt: number; expiresAt: number; userId: string; returnUrl?: string }>();

// Figma OAuth configuration
function getConfig() {
  return {
    clientId: process.env.FIGMA_CLIENT_ID,
    clientSecret: process.env.FIGMA_CLIENT_SECRET,
    redirectUri: process.env.FIGMA_REDIRECT_URI,
    frontendUrl: process.env.FRONTEND_URL
  };
}

/**
 * POST /api/auth/figma/init-oauth
 * Generates OAuth URL for frontend to open in popup
 */
router.post('/figma/init-oauth', requireAuth, (req, res) => {
  const config = getConfig();

  // Generate random state for CSRF protection
  const state = crypto.randomBytes(32).toString('hex');

  // Get return URL from request (where to redirect after OAuth completes)
  const returnUrl = req.body.returnUrl || '/settings';

  // Store state with user ID, return URL, and expiration (5 minutes)
  oauthStates.set(state, {
    createdAt: Date.now(),
    expiresAt: Date.now() + 5 * 60 * 1000,
    userId: req.user!.id,
    returnUrl
  });

  // Clean up expired states
  cleanupExpiredStates();

  // Required scopes for reading Figma files (modern granular scopes)
  const scopes = 'file_content:read file_metadata:read';

  // Build Figma OAuth URL
  const authUrl = new URL('https://www.figma.com/oauth');
  authUrl.searchParams.set('client_id', config.clientId!);
  authUrl.searchParams.set('redirect_uri', config.redirectUri);
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');

  // Return URL for frontend to open
  res.json({ authUrl: authUrl.toString() });
});

/**
 * GET /api/auth/figma/callback
 * Handles OAuth callback from Figma
 */
router.get('/figma/callback', async (req, res) => {
  const config = getConfig();
  const { code, state } = req.query;

  // Validate state
  if (!state || typeof state !== 'string' || !oauthStates.has(state)) {
    return res.redirect(`${config.frontendUrl}/settings?figma_error=invalid_state`);
  }

  const stateData = oauthStates.get(state)!;
  if (Date.now() > stateData.expiresAt) {
    oauthStates.delete(state);
    return res.redirect(`${config.frontendUrl}/settings?figma_error=state_expired`);
  }

  const userId = stateData.userId;
  const returnUrl = stateData.returnUrl || '/settings';

  // Delete used state
  oauthStates.delete(state);

  if (!code || typeof code !== 'string') {
    return res.redirect(`${config.frontendUrl}/settings?figma_error=no_code`);
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://api.figma.com/v1/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        code,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code'
      })
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      console.error('Token exchange failed:', error);
      return res.redirect(`${config.frontendUrl}/settings?figma_error=token_exchange_failed`);
    }

    const tokenData = await tokenResponse.json();

    // Store Figma token in Supabase profile (encrypted)
    const encryptedToken = encrypt(tokenData.access_token);
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        figma_connected: true,
        figma_token: encryptedToken,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (updateError) {
      console.error('Failed to update profile:', updateError);
      return res.redirect(`${config.frontendUrl}${returnUrl}?figma_error=db_update_failed`);
    }

    // Redirect back to where user initiated OAuth (home page or settings)
    res.redirect(`${config.frontendUrl}${returnUrl}?figma_connected=success`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${config.frontendUrl}/settings?figma_error=server_error`);
  }
});

/**
 * GET /api/auth/figma/status
 * Check if user has Figma connected
 */
router.get('/figma/status', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('figma_connected')
      .eq('id', req.user!.id)
      .single();

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch Figma status' });
    }

    res.json({
      connected: data?.figma_connected || false
    });
  } catch (error) {
    console.error('Error fetching Figma status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/auth/figma/disconnect
 * Disconnect Figma account
 */
router.delete('/figma/disconnect', requireAuth, async (req, res) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        figma_connected: false,
        figma_token: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', req.user!.id);

    if (error) {
      return res.status(500).json({ error: 'Failed to disconnect Figma' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error disconnecting Figma:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to clean up expired states
function cleanupExpiredStates() {
  const now = Date.now();
  for (const [state, data] of oauthStates.entries()) {
    if (now > data.expiresAt) {
      oauthStates.delete(state);
    }
  }
}

/**
 * Middleware to get Figma access token from Supabase
 */
export async function getFigmaToken(req: any, res: any, next: any) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('figma_token, figma_connected')
      .eq('id', req.user.id)
      .single();

    if (error || !data?.figma_connected || !data?.figma_token) {
      return res.status(401).json({ error: 'Figma not connected' });
    }

    // Decrypt token before use
    req.figmaToken = decrypt(data.figma_token);
    next();
  } catch (error) {
    console.error('Error fetching Figma token:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export default router;
