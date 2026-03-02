/**
 * Projects Routes
 *
 * CRUD for the `projects` and `generations` tables.
 * All routes require authentication.
 *
 * Endpoints:
 *   POST   /api/projects                           - create project
 *   GET    /api/projects                           - list user projects
 *   GET    /api/projects/:id                       - get project + latest generation
 *   PATCH  /api/projects/:id                       - update project metadata
 *   DELETE /api/projects/:id                       - delete project
 *   POST   /api/projects/:id/generations           - save a completed generation
 */

import { Router } from 'express';
import { supabase } from './supabase.js';
import { requireAuth } from './middleware.js';
import * as fs from 'fs';
import * as path from 'path';

const WORKSPACES_DIR = process.env.WORKSPACES_DIR
    ? path.resolve(process.env.WORKSPACES_DIR)
    : path.resolve(process.cwd(), 'workspaces');

const router = Router();

// ─── POST /api/projects ───────────────────────────────────────────────────────
// Create a new project and return it with a real UUID.

router.post('/', requireAuth, async (req, res) => {
    try {
        const { name, description, figma_file_key, figma_frames } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({ error: 'Project name is required' });
        }

        const { data, error } = await supabase
            .from('projects')
            .insert({
                user_id: req.user!.id,
                name: name.trim().slice(0, 120),
                description: description ?? null,
                figma_file_key: figma_file_key ?? null,
                figma_frames: figma_frames ?? null,
                status: 'idle'
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({ project: data });
    } catch (err: any) {
        console.error('Create project error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to create project' });
    }
});

// ─── GET /api/projects ────────────────────────────────────────────────────────
// List all projects for the authenticated user, newest first.

router.get('/', requireAuth, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('projects')
            .select('id, name, description, status, figma_file_key, created_at, updated_at')
            .eq('user_id', req.user!.id)
            .order('updated_at', { ascending: false });

        if (error) throw error;

        res.json({ projects: data ?? [] });
    } catch (err: any) {
        console.error('List projects error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to list projects' });
    }
});

// ─── GET /api/projects/:id ────────────────────────────────────────────────────
// Get a single project with its most recent generation.

router.get('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        // Fetch project (ownership enforced by RLS + explicit where clause)
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('*')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Fetch latest generation (most recent successful one)
        const { data: generation } = await supabase
            .from('generations')
            .select('id, prompt, pipeline, status, files_created, sandpack_files, duration_ms, version, created_at, plan_data, file_actions')
            .eq('project_id', id)
            .eq('status', 'complete')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        res.json({ project, latestGeneration: generation ?? null });
    } catch (err: any) {
        console.error('Get project error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to get project' });
    }
});

// ─── PATCH /api/projects/:id ──────────────────────────────────────────────────
// Update project metadata (name, status, output_dir, etc.)

router.patch('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const allowedFields = ['name', 'description', 'status', 'output_dir', 'figma_file_key', 'figma_frames', 'auto_sync_github'];
        const updates: Record<string, any> = {};

        for (const field of allowedFields) {
            if (field in req.body) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        const { data, error } = await supabase
            .from('projects')
            .update(updates)
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .select()
            .single();

        if (error || !data) {
            return res.status(404).json({ error: 'Project not found or update failed' });
        }

        res.json({ project: data });
    } catch (err: any) {
        console.error('Update project error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to update project' });
    }
});

// ─── DELETE /api/projects/:id ─────────────────────────────────────────────────

router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', id)
            .eq('user_id', req.user!.id);

        if (error) throw error;

        res.json({ success: true });
    } catch (err: any) {
        console.error('Delete project error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to delete project' });
    }
});

// ─── POST /api/projects/:id/generations ───────────────────────────────────────
// Save a completed generation (called when SSE complete event fires).

router.post('/:id/generations', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { prompt, pipeline, status, files_created, sandpack_files, duration_ms, plan_data, file_actions, build_steps, journey } = req.body;

        // Verify ownership
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Get current version count
        const { count } = await supabase
            .from('generations')
            .select('id', { count: 'exact', head: true })
            .eq('project_id', id);

        const { data: generation, error } = await supabase
            .from('generations')
            .insert({
                project_id: id,
                prompt: prompt ?? null,
                pipeline: pipeline ?? 'quick',
                status: status ?? 'complete',
                files_created: files_created ?? [],
                sandpack_files: sandpack_files ?? null,
                duration_ms: duration_ms ?? 0,
                version: (count ?? 0) + 1,
                plan_data: plan_data ?? null,
                file_actions: file_actions ?? null,
                build_steps: build_steps ?? null,
                journey: journey ?? null
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({ generation });
    } catch (err: any) {
        console.error('Save generation error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to save generation' });
    }
});

// ── PATCH /api/projects/:id/generations/:genId ────────────────────────────────
// Update an existing generation (used to change status from 'incomplete' to 'complete')
router.patch('/:id/generations/:genId', requireAuth, async (req, res) => {
    try {
        const { id, genId } = req.params;
        const updateData = req.body;

        // Verify ownership
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Update generation
        const { data: generation, error } = await supabase
            .from('generations')
            .update(updateData)
            .eq('id', genId)
            .eq('project_id', id)
            .select()
            .single();

        if (error) throw error;

        res.json({ generation });
    } catch (err: any) {
        console.error('Update generation error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to update generation' });
    }
});

// ── GET /api/projects/:id/generations ─────────────────────────────────────────
// List all generations for a project (no sandpack_files — too large)
router.get('/:id/generations', requireAuth, async (req, res) => {
    const { id } = req.params;
    try {
        // Verify project ownership
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const { data: generations, error } = await supabase
            .from('generations')
            .select('id, version, prompt, pipeline, status, files_created, file_actions, build_steps, plan_data, duration_ms, created_at')
            .eq('project_id', id)
            .order('version', { ascending: true });

        if (error) throw error;

        res.json({ generations: generations ?? [] });
    } catch (err: any) {
        console.error('List generations error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to list generations' });
    }
});

// ── GET /api/projects/:id/generations/:genId ──────────────────────────────────
// Get a single generation with full sandpack_files (for version restore)
router.get('/:id/generations/:genId', requireAuth, async (req, res) => {
    const { id, genId } = req.params;
    try {
        // Verify project ownership via join
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const { data: generation, error } = await supabase
            .from('generations')
            .select('*')
            .eq('id', genId)
            .eq('project_id', id)
            .single();

        if (error || !generation) {
            return res.status(404).json({ error: 'Generation not found' });
        }

        res.json({ generation });
    } catch (err: any) {
        console.error('Get generation error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to get generation' });
    }
});

// ── GET /api/projects/:id/messages ────────────────────────────────────────────
// Load all chat messages for a project, ordered oldest → newest.
router.get('/:id/messages', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        // Verify project ownership
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const { data: messages, error } = await supabase
            .from('chat_messages')
            .select('id, role, content, created_at')
            .eq('project_id', id)
            .order('created_at', { ascending: true });

        if (error) throw error;

        res.json({ messages: messages ?? [] });
    } catch (err: any) {
        console.error('List messages error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to list messages' });
    }
});

// ── POST /api/projects/:id/messages ───────────────────────────────────────────
// Save a single chat message (user or assistant).
router.post('/:id/messages', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { role, content } = req.body;

        if (!role || !content) {
            return res.status(400).json({ error: 'role and content are required' });
        }
        if (!['user', 'assistant'].includes(role)) {
            return res.status(400).json({ error: 'role must be user or assistant' });
        }

        // Verify project ownership
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const { data: message, error } = await supabase
            .from('chat_messages')
            .insert({ project_id: id, role, content })
            .select('id, role, content, created_at')
            .single();

        if (error) throw error;

        res.status(201).json({ message });
    } catch (err: any) {
        console.error('Save message error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to save message' });
    }
});

// ── GET /api/projects/:id/workspace-files ─────────────────────────────────────
// Read sandpack-formatted files directly from the on-disk workspace.
// Returns null if the workspace hasn't been set up yet — frontend falls back
// to the Supabase snapshot (latestGeneration.sandpack_files) in that case.
// This ensures the file tree always reflects the CURRENT disk state, not just
// the last successfully saved generation.
router.get('/:id/workspace-files', requireAuth, async (req, res) => {
    try {
        const id = req.params.id as string;

        // Verify ownership before exposing any disk paths
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const workspaceDir = path.join(WORKSPACES_DIR, id);
        const packageJsonPath = path.join(workspaceDir, 'package.json');

        if (!fs.existsSync(packageJsonPath)) {
            // Workspace not on disk — tell the frontend to use Supabase snapshot
            return res.json({ sandpackFiles: null });
        }

        const files: Record<string, { code: string; hidden?: boolean }> = {};
        const webExts = new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.json', '.svg', '.html']);

        // Config files (hidden from tree but needed by Sandpack)
        const configFiles = [
            { disk: 'package.json',       sp: '/package.json',       hidden: true },
            { disk: 'index.html',         sp: '/index.html',         hidden: true },
            { disk: 'vite.config.ts',     sp: '/vite.config.ts',     hidden: true },
            { disk: 'tsconfig.json',      sp: '/tsconfig.json',      hidden: true },
            { disk: 'tailwind.config.js', sp: '/tailwind.config.js', hidden: true },
            { disk: 'postcss.config.js',  sp: '/postcss.config.js',  hidden: true },
        ];
        for (const { disk, sp, hidden } of configFiles) {
            const full = path.join(workspaceDir, disk);
            if (fs.existsSync(full)) {
                files[sp] = { code: fs.readFileSync(full, 'utf-8'), hidden };
            }
        }

        // Recursively read src/
        const addDir = (dir: string, spBase: string) => {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                const spPath = `${spBase}/${entry.name}`;
                if (entry.isDirectory()) {
                    addDir(full, spPath);
                } else if (entry.isFile() && webExts.has(path.extname(entry.name).toLowerCase())) {
                    const isHidden = entry.name.startsWith('.')
                        || spPath.includes('/components/ui/')
                        || spPath.includes('/lib/');
                    files[spPath] = { code: fs.readFileSync(full, 'utf-8'), hidden: isHidden };
                }
            }
        };
        addDir(path.join(workspaceDir, 'src'), '/src');

        res.json({ sandpackFiles: files });
    } catch (err: any) {
        console.error('Workspace files error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to read workspace files' });
    }
});

// ── DELETE /api/projects/:id/workspace ────────────────────────────────────────
// Delete workspace directory after successful generation save
router.delete('/:id/workspace', requireAuth, async (req, res) => {
    try {
        const id = req.params.id as string;

        // Verify ownership before deleting workspace
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', id)
            .eq('user_id', req.user!.id)
            .single();

        if (projectError || !project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const workspaceDir = path.join(WORKSPACES_DIR, id);

        if (fs.existsSync(workspaceDir)) {
            fs.rmSync(workspaceDir, { recursive: true, force: true });
            console.log(`🗑️  Deleted workspace: ${workspaceDir}`);
            res.json({ success: true, message: 'Workspace deleted' });
        } else {
            // Workspace doesn't exist - not an error
            res.json({ success: true, message: 'Workspace already cleaned up' });
        }
    } catch (err: any) {
        console.error('Delete workspace error:', err);
        res.status(500).json({ error: err.message ?? 'Failed to delete workspace' });
    }
});

export default router;
