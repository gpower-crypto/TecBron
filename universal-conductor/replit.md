# Universal Conductor / CodeForge

An AI-powered "build software with AI" platform called **CodeForge**. Users describe what they want to build, and the system uses LLMs (Anthropic Claude, Google Gemini) to generate React/Vite projects. Supports Figma import, GitHub export, Stripe payments, and Supabase auth.

## Project Structure

```
universal-conductor/
├── conductor/          # Node.js/Express backend API (port 3001)
│   ├── server.ts       # Main Express server entry point
│   ├── auth/           # Supabase auth, Figma OAuth, GitHub OAuth
│   ├── payment/        # Stripe payment routes
│   ├── engine/         # LLM agents and tools
│   └── utils/          # Logger, token tracker
├── design-system-pro/  # React + Vite frontend (port 5000)
│   ├── App.tsx         # Main React app with routing
│   ├── pages/          # Landing, Login, Signup, Home, Dashboard, etc.
│   ├── components/     # UI components and layouts
│   └── context/        # Auth and Toast context providers
├── base-project/       # Template for generated apps
├── workspaces/         # Generated app workspaces (UUID-named)
└── engine/             # LLM agent code
```

## Workflows

- **Start application**: `cd universal-conductor/design-system-pro && npm run dev` → port 5000 (webview)
- **Backend API**: `cd universal-conductor && ./node_modules/.bin/tsx conductor/server.ts` → port 3001 (console)

## Key Configuration

- Frontend at `design-system-pro/vite.config.ts`: port 5000, `allowedHosts: true`, proxy `/api` → `localhost:3001`
- Backend at `conductor/server.ts`: port 3001, CORS configured
- Supabase credentials in `design-system-pro/.env`
- Backend env vars needed: `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `STRIPE_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`

## Important: API URL Pattern

- Frontend uses `VITE_API_URL ?? ''` (nullish coalescing) — NOT `|| 'http://localhost:3001'`
- When `VITE_API_URL` is empty/unset, API calls go through the Vite proxy (`/api/...`)
- The Vite proxy forwards `/api` → `localhost:3001` (backend)
- Orchestrator's `saveRegistry()` uses Supabase client directly (not HTTP) to update project status

## Model Configuration

- **Default model**: `gemini-3-flash-preview` (best, first in chain)
- **Fallback chain**: `gemini-3-flash-preview` → `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.0-flash` → `gemini-flash-lite-latest`
- **Inter-call delay**: 300ms (configurable via `minDelayMs` in `engine/agent.ts`)
- **LangGraph v1.x streaming**: chunks are `{ agent: { messages: [...] } }` — accumulate all messages across chunks

## Frontend SSE Progress

- Progress events are filtered: infra messages go to terminal only, generation signals upgrade the loading bubble to a GenerationMessage card
- Generation signal patterns include: "Executing Quick/Full", "Phase 1/2/3", "Building Frame", "Flow Mapping", etc.
- Quick pipeline sends files only in the `complete` event; Full pipeline sends incremental `file` events
- `messagesRef` keeps messages state in sync for non-render reads (avoids side effects in state updaters)

## Figma Pipeline Architecture (Optimized 2-Pass)

The Full (Figma) pipeline in `conductor/orchestrator.ts` uses a 2-pass algorithm:

**Pass 0 — Foundation (programmatic, 0 LLM calls):**
- Copy base-project template, link shared node_modules, register all shadcn primitives from template

**Pass 1 — Global Planning (1 LLM call for ALL frames):**
- Uses summarized Figma skeleton to identify needed shadcn primitives and shared components globally
- Installs all primitives via `npx shadcn-ui@latest add <name>` directly (no LLM needed)
- Result cached in build registry so subsequent runs skip this step

**Pass 2 — Build Each Frame (1 LLM call per frame):**
- Single agent call with full Figma JSON + context of available primitives and built components
- Agent decides file structure: creates page + any extracted component files in one shot
- After each frame, `scanAndRegisterNewComponents()` updates registry so later frames know what's available

**Post-processing (0 LLM calls):**
- `wireRoutesInApp()` programmatically generates App.tsx from the registry

**Call count comparison:**
- Old: 1 (flow map) + 1 (routing shell) + N_frames × (1 deduction + P primitives + C components + 1 page + 1 route update) ≈ 30-40+ calls
- New: 1 (flow map) + 1 (global plan) + N_frames × 1 (frame build) ≈ 7 calls for a 5-frame app

## Token Optimization

- Full deepData sent once per frame (in Pass 2 frame build), not 2-3 times as in old architecture
- Agent history limited to 6 messages; disabled for independent build tasks
- Prompt caching via `promptCache` Map (keyed on fileKey + registryHash, 10min TTL)

## UI Quality Prompts

- Core system prompt enforces responsive design, hover/focus states, full content rendering
- Creative mode: detailed rules for responsive layouts, interactivity, visual hierarchy, component composition
- Quick builder: explicit UI quality section requiring responsive breakpoints, hover states, realistic content
- Orchestrator page build: explicitly lists component imports and requires ALL to be rendered

## Message Persistence & Restoration

- On page reload, ProjectDetails fetches both chat messages AND all generations in parallel
- Messages and generation cards are merged and sorted by timestamp for full conversation timeline
- Generation cards show file actions (each edited file path) from the `file_actions` column
- If no file_actions exist, falls back to `files_created` paths
- Incomplete generations show "Generation was interrupted" status
- `setIsPageLoading(false)` is always called, preventing loading hang

## Follow-up Generation Flow

- Text-only follow-up on existing workspace → forced to QUICK pipeline (incremental edit)
- Figma follow-up (new frame uploaded) → routes to FULL pipeline (adds new page)
- Workspace is reused via sessionId (project UUID) → same directory for all generations
- Orchestrator uses build registry to skip completed frames (incremental builds)

## Tech Stack

- **Frontend**: React 19, Vite 6, TypeScript, Tailwind CSS, React Router, Supabase JS
- **Backend**: Node.js, Express 5, TypeScript (tsx), LangChain, LangGraph, Anthropic, Google GenAI, Supabase, Stripe
- **Auth**: Supabase (email/password + OAuth via Figma/GitHub)
- **Payments**: Stripe
