/**
 * Vercel Deployment Routes
 *
 * Deploys generated project files to Vercel via the Vercel REST API.
 * Returns a live preview URL stored on the project record.
 *
 * File source strategy:
 *   Primary  → DB sandpack_files (same complete snapshot the Sandpack preview uses)
 *   Fallback → workspace disk    (if DB has nothing yet)
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import { supabase } from './supabase.js';
import { requireAuth } from './middleware.js';

// Resolve workspace root — same logic as quick-builder.ts
const WORKSPACES_DIR = process.env.WORKSPACES_DIR
  ? path.resolve(process.env.WORKSPACES_DIR)
  : path.resolve(process.cwd(), 'workspaces');

// Base-project path — always contains the complete, up-to-date package.json with all deps
const BASE_PROJECT_DIR = path.resolve(process.cwd(), 'base-project');

/**
 * Return a merged package.json string: base-project deps as the floor,
 * project-specific deps layered on top (so AI-added packages are preserved).
 * This guarantees radix-ui and all shadcn deps are always present on Vercel.
 */
function mergePackageJson(projectPkgJson: string): string {
  try {
    const basePkgPath = path.join(BASE_PROJECT_DIR, 'package.json');
    if (!fs.existsSync(basePkgPath)) return projectPkgJson;

    const base = JSON.parse(fs.readFileSync(basePkgPath, 'utf-8'));
    const project = JSON.parse(projectPkgJson);

    const merged = {
      ...project,
      scripts: { ...project.scripts, build: 'vite build' }, // always use vite build
      dependencies: { ...base.dependencies, ...(project.dependencies ?? {}) },
      devDependencies: { ...base.devDependencies, ...(project.devDependencies ?? {}) },
    };
    return JSON.stringify(merged, null, 2);
  } catch {
    return projectPkgJson; // if anything fails, return original
  }
}

/**
 * Read all deployable files from a workspace directory (disk fallback).
 * Returns them as { path → code } — ready to pass to the Vercel deploy API.
 */
function readWorkspaceFiles(workspaceDir: string): Record<string, string> {
  const out: Record<string, string> = {};

  const CONFIG_FILES = [
    'package.json', 'index.html',
    'vite.config.ts', 'tsconfig.json', 'tsconfig.node.json', 'tsconfig.app.json',
    'tailwind.config.js', 'postcss.config.js',
  ];
  for (const f of CONFIG_FILES) {
    const full = path.join(workspaceDir, f);
    if (fs.existsSync(full)) out[f] = fs.readFileSync(full, 'utf-8');
  }

  // Recursively read src/
  const readDir = (dir: string, rel: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      const relPath  = `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        readDir(fullPath, relPath);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (['.ts', '.tsx', '.js', '.jsx', '.css', '.json', '.svg', '.html'].includes(ext)) {
          out[relPath] = fs.readFileSync(fullPath, 'utf-8');
        }
      }
    }
  };

  const srcDir = path.join(workspaceDir, 'src');
  if (fs.existsSync(srcDir)) readDir(srcDir, 'src');

  return out;
}

const router = express.Router();

const VERCEL_API = 'https://api.vercel.com';

function getConfig() {
  return {
    token: process.env.VERCEL_TOKEN,
    teamId: process.env.VERCEL_TEAM_ID // optional
  };
}

// ── POST /api/projects/:id/deploy/vercel ────────────────────────────────────
router.post('/:id/deploy/vercel', requireAuth, async (req, res) => {
  const { id } = req.params;
  const config = getConfig();

  if (!config.token) {
    return res.status(500).json({ error: 'VERCEL_TOKEN not configured on the server.' });
  }

  try {
    // 1. Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', id)
      .eq('user_id', req.user!.id)
      .single();

    if (projectError || !project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 2. Get files — DB sandpack_files is the primary source (same complete snapshot Sandpack uses).
    //    This guarantees UI components and all generated files are present, even if the workspace
    //    on disk is incomplete (e.g. pre-dates the base-project template update).
    //    Fall back to workspace disk only when DB has no sandpack_files yet.
    let sourceFiles: Record<string, string>;

    const { data: generation } = await supabase
      .from('generations')
      .select('sandpack_files')
      .eq('project_id', id)
      .eq('status', 'complete')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (generation?.sandpack_files) {
      console.log(`[Vercel] Using DB sandpack_files for project ${id}`);
      const sp = generation.sandpack_files as Record<string, { code: string }>;
      sourceFiles = Object.fromEntries(
        Object.entries(sp)
          .filter(([, v]) => typeof v?.code === 'string')
          .map(([k, v]) => [k.replace(/^\//, ''), v.code])
      );
    } else {
      const workspaceDir = path.join(WORKSPACES_DIR, id);
      if (fs.existsSync(path.join(workspaceDir, 'package.json'))) {
        console.log(`[Vercel] DB has no sandpack_files, falling back to workspace disk: ${workspaceDir}`);
        sourceFiles = readWorkspaceFiles(workspaceDir);
      } else {
        return res.status(400).json({ error: 'No generated files found. Generate code first.' });
      }
    }

    if (Object.keys(sourceFiles).length === 0) {
      return res.status(400).json({ error: 'No deployable files found for this project.' });
    }

    // 3a. Merge package.json with base-project to guarantee all shadcn/radix deps are present.
    //     Also forces build script to "vite build" (skips tsc strict type-checking).
    if (sourceFiles['package.json']) {
      sourceFiles['package.json'] = mergePackageJson(sourceFiles['package.json']);
    }

    // 3b. Inject any missing base-project files into the deploy.
    //     This covers: src/components/ui/*.tsx, vercel.json, hooks/, etc.
    //     Older generated projects may predate the shadcn components being added to the template.
    if (fs.existsSync(BASE_PROJECT_DIR)) {
      const baseFiles = readWorkspaceFiles(BASE_PROJECT_DIR);
      for (const [filePath, code] of Object.entries(baseFiles)) {
        // Only add base files that the project doesn't already have
        if (!(filePath in sourceFiles)) {
          sourceFiles[filePath] = code;
        }
      }

      // Always inject vercel.json (SPA rewrites) — needed for client-side routing to work on Vercel
      const vercelJsonPath = path.join(BASE_PROJECT_DIR, 'vercel.json');
      if (fs.existsSync(vercelJsonPath)) {
        sourceFiles['vercel.json'] = fs.readFileSync(vercelJsonPath, 'utf-8');
      }
    }

    // 3c. Always override main.tsx with a hardcoded BrowserRouter bootstrap.
    //     This is the canonical entry point: BrowserRouter wraps App, period.
    //     Hardcoded here so it never depends on a disk file being present or correct.
    //     App.tsx and pages are untouched; only the bootstrap entry point is overridden.
    const mainTsxContent = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
`;
    const mainKey = Object.keys(sourceFiles).find(k => k.endsWith('main.tsx') || k.endsWith('main.jsx'));
    if (mainKey) {
      sourceFiles[mainKey] = mainTsxContent;
    } else {
      sourceFiles['src/main.tsx'] = mainTsxContent;
    }
    console.log(`[Vercel] main.tsx overridden with BrowserRouter bootstrap (key: ${mainKey ?? 'src/main.tsx'})`);

    // 3e. Remove tsconfig project references if tsconfig.node.json doesn't exist.
    if (sourceFiles['tsconfig.json'] && !sourceFiles['tsconfig.node.json'] && !sourceFiles['tsconfig.app.json']) {
      try {
        const tc = JSON.parse(sourceFiles['tsconfig.json']);
        delete tc.references;
        sourceFiles['tsconfig.json'] = JSON.stringify(tc, null, 2);
      } catch { /* leave as-is if invalid JSON */ }
    }

    // 4. Build Vercel file list
    // Vercel v13: encoding defaults to 'base64' if omitted — convert all text to base64 explicitly.
    const files = Object.entries(sourceFiles).map(([filePath, code]) => ({
      file: filePath,
      data: Buffer.from(code).toString('base64'),
      encoding: 'base64' as const
    }));

    // 5. Create Vercel deployment
    const projectName = project.name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 52);

    const deployUrl = new URL(`${VERCEL_API}/v13/deployments`);
    if (config.teamId) deployUrl.searchParams.set('teamId', config.teamId);

    const deployRes = await fetch(deployUrl.toString(), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: projectName,
        target: 'production',  // promotes to stable alias: {name}.vercel.app
        files,
        projectSettings: {
          framework: 'vite',
          buildCommand: 'npm run build',
          outputDirectory: 'dist',
          installCommand: 'npm install'
        }
      })
    });

    if (!deployRes.ok) {
      const errBody = await deployRes.text();
      console.error('Vercel deploy error:', deployRes.status, errBody);
      let detail = errBody;
      try { detail = JSON.parse(errBody)?.error?.message ?? errBody; } catch { /* keep raw */ }
      return res.status(502).json({ error: `Vercel: ${detail}` });
    }

    const deployment = await deployRes.json() as any;
    const deploymentId = deployment.id as string;

    if (!deploymentId) {
      console.error('Vercel response missing id:', deployment);
      return res.status(502).json({ error: 'Vercel returned no deployment ID' });
    }

    // 6. Poll until deployment is READY or fails (Vercel builds take 30–120s)
    const vercelHeaders = { Authorization: `Bearer ${config.token}` };
    let readyUrl = deployment.url as string | undefined;
    const pollStart = Date.now();
    const POLL_TIMEOUT = 3 * 60 * 1000; // 3 min max

    while (Date.now() - pollStart < POLL_TIMEOUT) {
      await new Promise(r => setTimeout(r, 4000)); // poll every 4s

      const pollUrl = `${VERCEL_API}/v13/deployments/${deploymentId}`;
      const pollRes = await fetch(pollUrl, { headers: vercelHeaders });
      if (!pollRes.ok) break; // stop polling on error

      const status = await pollRes.json() as any;
      console.log(`Vercel build state: ${status.readyState}`);

      if (status.readyState === 'READY') {
        // For production deployments Vercel assigns aliases — prefer the first alias
        // (the stable {name}.vercel.app URL) over the per-deployment hash URL.
        const aliases: string[] | undefined = status.alias ?? status.aliases;
        if (aliases && aliases.length > 0) {
          readyUrl = aliases[0];
        } else {
          readyUrl = status.url ?? readyUrl;
        }
        console.log(`[Vercel] Deployment ready. alias: ${aliases?.[0]} url: ${status.url}`);
        break;
      }

      if (status.readyState === 'ERROR' || status.readyState === 'CANCELED') {
        // Fetch build events so we can surface the real error line, not just exit code 1.
        let buildDetail = status.errorMessage ?? 'Build failed on Vercel';
        try {
          const eventsRes = await fetch(
            `${VERCEL_API}/v2/deployments/${deploymentId}/events`,
            { headers: vercelHeaders }
          );
          if (eventsRes.ok) {
            const events = await eventsRes.json() as any[];
            // Find the last error/stderr lines
            const errorLines = events
              .filter((e: any) => e.type === 'stderr' || (e.type === 'stdout' && e.text?.startsWith('error')))
              .map((e: any) => e.text)
              .filter(Boolean)
              .slice(-20)
              .join('\n');
            if (errorLines) {
              console.error(`[Vercel] Build error details:\n${errorLines}`);
              buildDetail = errorLines;
            }
          }
        } catch { /* keep original message */ }
        return res.status(502).json({ error: `Vercel build failed: ${buildDetail}` });
      }
      // BUILDING / INITIALIZING / QUEUED — keep polling
    }

    if (!readyUrl) {
      return res.status(502).json({ error: 'Vercel deployment timed out or URL unavailable' });
    }

    const previewUrl = readyUrl.startsWith('http') ? readyUrl : `https://${readyUrl}`;

    // 7. Store preview URL in project
    await supabase
      .from('projects')
      .update({
        vercel_deployment_id: deploymentId,
        vercel_preview_url: previewUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    res.json({ url: previewUrl, deploymentId });
  } catch (err: any) {
    console.error('Vercel deploy route error:', err);
    res.status(500).json({ error: err.message ?? 'Deployment failed' });
  }
});

export default router;
