/**
 * GitHub OAuth Routes + Repository Push
 *
 * Handles GitHub OAuth flow and stores tokens in Supabase profiles.
 * Mirrors the Figma OAuth pattern (popup-based, CSRF state, redirect back to settings).
 */

import express from 'express';
import crypto from 'crypto';
import { Octokit } from '@octokit/rest';
import { supabase } from './supabase.js';
import { requireAuth } from './middleware.js';
import { encrypt, decrypt } from '../utils/encryption.js';

const router = express.Router();

function getConfig() {
  return {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    redirectUri: process.env.GITHUB_REDIRECT_URI || 'http://localhost:3001/api/auth/github/callback',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000'
  };
}

// ── CSRF state: HMAC-signed token (survives server restarts — no in-memory Map) ──
// Format: base64(userId|expiresAt|hmac) — pipes as delimiter to avoid UUID/timestamp collisions
function createState(userId: string): string {
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 min
  const payload = `${userId}|${expiresAt}`;
  const secret = process.env.GITHUB_CLIENT_SECRET || 'dev-secret';
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  // Use plain base64 — more reliable across Node.js versions
  return Buffer.from(`${payload}|${sig}`).toString('base64');
}

function verifyState(state: string): { userId: string } | null {
  try {
    // GitHub may URL-encode the state when it redirects back — decode first
    const normalized = decodeURIComponent(state);
    const decoded = Buffer.from(normalized, 'base64').toString('utf-8');
    const parts = decoded.split('|');
    // Expect: [userId, expiresAt, sig]
    if (parts.length !== 3) {
      console.error('[GitHub OAuth] State decode failed — parts:', parts.length, '| raw:', decoded.slice(0, 60));
      return null;
    }
    const [userId, expiresAtStr, sig] = parts;
    const payload = `${userId}|${expiresAtStr}`;
    const secret = process.env.GITHUB_CLIENT_SECRET || 'dev-secret';
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    if (sig !== expected) {
      console.error('[GitHub OAuth] State HMAC mismatch');
      return null;
    }
    if (Date.now() > parseInt(expiresAtStr, 10)) {
      console.error('[GitHub OAuth] State expired');
      return null;
    }
    return { userId };
  } catch (err) {
    console.error('[GitHub OAuth] verifyState threw:', err);
    return null;
  }
}

// ── POST /api/auth/github/init-oauth ─────────────────────────────────────────
// Generates OAuth URL for frontend to open in popup
router.post('/github/init-oauth', requireAuth, (req, res) => {
  const config = getConfig();

  if (!config.clientId) {
    return res.status(500).json({ error: 'GITHUB_CLIENT_ID not configured' });
  }

  const state = createState(req.user!.id);

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', config.clientId);
  authUrl.searchParams.set('redirect_uri', config.redirectUri);
  authUrl.searchParams.set('scope', 'repo');
  authUrl.searchParams.set('state', state);

  res.json({ authUrl: authUrl.toString() });
});

// ── GET /api/auth/github/callback ────────────────────────────────────────────
// Handles OAuth callback from GitHub
router.get('/github/callback', async (req, res) => {
  const config = getConfig();
  const { code, state } = req.query;
  console.log('[GitHub OAuth] Callback hit — code:', !!code, '| state:', typeof state, state ? (state as string).slice(0, 20) + '...' : 'MISSING');

  // Helper: close the popup and send a postMessage to the opener
  const sendPopupResult = (type: 'github_oauth_success' | 'github_oauth_error', payload: Record<string, string>) => {
    const data = JSON.stringify({ type, ...payload });
    res.send(`<!DOCTYPE html><html><head><title>GitHub OAuth</title></head><body>
<script>
  try { window.opener && window.opener.postMessage(${data}, '*'); } catch(e) {}
  window.close();
<\/script>
<p style="font-family:sans-serif;padding:20px">${type === 'github_oauth_success' ? 'Connected! You can close this window.' : 'Error. You can close this window.'}</p>
</body></html>`);
  };

  if (!state || typeof state !== 'string') {
    return sendPopupResult('github_oauth_error', { error: 'missing_state' });
  }

  const stateData = verifyState(state);
  if (!stateData) {
    return sendPopupResult('github_oauth_error', { error: 'invalid_state' });
  }

  const userId = stateData.userId;

  if (!code || typeof code !== 'string') {
    return sendPopupResult('github_oauth_error', { error: 'no_code' });
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri
      })
    });

    if (!tokenResponse.ok) {
      return sendPopupResult('github_oauth_error', { error: 'token_exchange_failed' });
    }

    const tokenData = await tokenResponse.json() as any;

    if (tokenData.error) {
      console.error('GitHub OAuth error:', tokenData.error_description);
      return sendPopupResult('github_oauth_error', { error: tokenData.error });
    }

    const accessToken = tokenData.access_token as string;

    // Fetch GitHub username
    const octokit = new Octokit({ auth: accessToken });
    const { data: ghUser } = await octokit.users.getAuthenticated();

    // Encrypt token before storing
    const encryptedToken = encrypt(accessToken);

    // Store in Supabase profile
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        github_token: encryptedToken,
        github_username: ghUser.login,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (updateError) {
      console.error('Failed to save GitHub token:', updateError);
      return sendPopupResult('github_oauth_error', { error: 'db_update_failed' });
    }

    return sendPopupResult('github_oauth_success', { username: ghUser.login });
  } catch (err: any) {
    console.error('GitHub OAuth callback error:', err);
    return sendPopupResult('github_oauth_error', { error: 'callback_failed' });
  }
});

// ── GET /api/auth/github/status ──────────────────────────────────────────────
// Check GitHub connection status
router.get('/github/status', requireAuth, async (req, res) => {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('github_token, github_username')
      .eq('id', req.user!.id)
      .single();

    const connected = !!(profile?.github_token);
    res.json({ connected, username: profile?.github_username ?? null });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/auth/github/disconnect ───────────────────────────────────────
router.delete('/github/disconnect', requireAuth, async (req, res) => {
  try {
    await supabase
      .from('profiles')
      .update({ github_token: null, github_username: null, updated_at: new Date().toISOString() })
      .eq('id', req.user!.id);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/projects/:id/github/push ───────────────────────────────────────
// Push generated files to a GitHub repository
router.post('/:id/github/push', requireAuth, async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Get user's GitHub token
    const { data: profile } = await supabase
      .from('profiles')
      .select('github_token, github_username')
      .eq('id', req.user!.id)
      .single();

    if (!profile?.github_token) {
      return res.status(403).json({ error: 'GitHub not connected. Connect in Settings first.' });
    }

    // Decrypt token
    const githubToken = decrypt(profile.github_token);

    // 2. Get project + latest generation
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', id)
      .eq('user_id', req.user!.id)
      .single();

    if (projectError || !project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const { data: generation } = await supabase
      .from('generations')
      .select('sandpack_files, files_created')
      .eq('project_id', id)
      .eq('status', 'complete')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!generation?.sandpack_files) {
      return res.status(400).json({ error: 'No generated files found for this project. Generate code first.' });
    }

    // 3. Build Octokit client
    const octokit = new Octokit({ auth: githubToken });
    const owner = profile.github_username!;
    const repo = project.name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 100);
    const branch = 'main';

    // 4. Create repo if it doesn't exist
    try {
      await octokit.repos.get({ owner, repo });
    } catch {
      await octokit.repos.createForAuthenticatedUser({
        name: repo,
        description: `Generated by Universal Conductor`,
        auto_init: true,
        private: false
      });
      // Wait a moment for GitHub to initialise the repo
      await new Promise(r => setTimeout(r, 1500));
    }

    // 5. Get current HEAD SHA for base tree
    const { data: refData } = await octokit.git.getRef({ owner, repo, ref: `heads/${branch}` });
    const baseSha = refData.object.sha;
    const { data: baseCommit } = await octokit.git.getCommit({ owner, repo, commit_sha: baseSha });
    const baseTreeSha = baseCommit.tree.sha;

    // 6. Create blobs for all files
    const sandpackFiles = generation.sandpack_files as Record<string, { code: string }>;
    const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

    for (const [filePath, { code }] of Object.entries(sandpackFiles)) {
      const cleanPath = filePath.replace(/^\//, '');
      const { data: blob } = await octokit.git.createBlob({
        owner,
        repo,
        content: Buffer.from(code).toString('base64'),
        encoding: 'base64'
      });
      treeItems.push({ path: cleanPath, mode: '100644', type: 'blob', sha: blob.sha });
    }

    // 7. Create new tree
    const { data: newTree } = await octokit.git.createTree({
      owner,
      repo,
      base_tree: baseTreeSha,
      tree: treeItems
    });

    // 8. Create commit
    const { data: newCommit } = await octokit.git.createCommit({
      owner,
      repo,
      message: `feat: update generated code\n\nGenerated by Universal Conductor`,
      tree: newTree.sha,
      parents: [baseSha]
    });

    // 9. Update branch ref (force: true — generator always overwrites, no merge conflicts)
    await octokit.git.updateRef({
      owner,
      repo,
      ref: `heads/${branch}`,
      sha: newCommit.sha,
      force: true
    });

    const repoUrl = `https://github.com/${owner}/${repo}`;

    // 10. Store repo URL in project
    await supabase
      .from('projects')
      .update({ github_repo: repoUrl, github_last_sync: new Date().toISOString() })
      .eq('id', id);

    res.json({ repoUrl, branch, filesCount: treeItems.length });
  } catch (err: any) {
    console.error('GitHub push error:', err);
    res.status(500).json({ error: err.message ?? 'Failed to push to GitHub' });
  }
});

export default router;
