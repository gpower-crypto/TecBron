# TecBron

**AI-powered application development platform — from natural-language requirements or Figma designs to interactive React applications.**

TecBron is an independent full-stack product I built for founders and developers who want to turn designs and ideas into working frontends, then inspect, refine, preview and export the generated application in one workspace.

The engineering challenge is not simply generating a screen. It is keeping a multi-page application coherent: shared components must be reused, dependencies resolved, routes assembled and subsequent edits applied to the existing project.

[Product case study and architecture walkthrough](https://mohan-krishna-devflow.vercel.app/#projects)

## Product workflow

```mermaid
flowchart TD
    A["Natural-language prompt"] --> C["Request router"]
    B["Figma file and selected frames"] --> C
    C --> D["Quick generation / iterative edit"]
    C --> E["Design extraction and flow mapping"]
    E --> F["Pass 1: global component and dependency plan"]
    F --> G["Install UI primitives programmatically"]
    G --> H["Pass 2: generate frames with shared registry"]
    H --> I["Assemble application routes"]
    D --> J["LangGraph agents and workspace tools"]
    I --> K["Generated project files"]
    J --> K
    K --> L["Stream progress and files to the workspace"]
    L --> M["Interactive preview / inspect / refine"]
    M --> N["Persist versions and export to GitHub"]
    M --> D
```

The diagram is a conceptual overview of the implemented paths, not a screenshot of the application.

| Capability | Implementation |
| --- | --- |
| Conversational development | Prompt-driven creation and iterative changes; project context and chat history |
| Figma-to-React | Figma OAuth, structured design extraction, selected-frame generation, shared component planning and programmatic routing |
| Agent execution | LangGraph agents, custom MCP filesystem tooling, model selection, retries and fallback |
| Interactive workspace | File explorer, code inspection, responsive live preview, execution progress and version history |
| Persistence | Supabase projects, generation snapshots, conversations and project restoration |
| Integrations | GitHub OAuth and repository export; Stripe Checkout, subscription and credit-top-up logic |
| Deployment | Containerized Express backend and a separately built React/Vite frontend |

During earlier testing, selected requests generated complete interactive React frontends in approximately **1–2 minutes**. This is an observed development result, not a guaranteed runtime or a reproducible benchmark published in this repository.

## Engineering decisions

### Dependency-aware generation

The full Figma pipeline uses a two-pass approach rather than independently generating every screen.

1. Extract structured design data and map frames into application flows.
2. Plan shared components, UI primitives and build order across the selected frames.
3. Install the required primitives programmatically.
4. Generate each frame using the existing component registry and record completed components and pages.
5. Assemble the application routes programmatically.

This keeps context focused, reduces unnecessary model calls and gives subsequent frames access to already generated components. The registry also supports resuming a partially completed build.

Start with [the orchestrator](conductor/orchestrator.ts), [flow mapper](conductor/flow-mapper.ts) and [unified pipeline](conductor/unified-pipeline.ts).

### Agents, streamed execution and live previews

The request router chooses the appropriate path for conversational, quick-generation or Figma-based requests. The agent runtime uses workspace tools to inspect and modify project files. Server-sent events carry generation progress, file updates, completion and errors to the UI; cancellation propagates through the generation flow.

The current preview implementation is a browser-based Babel/iframe renderer in the component named `SandpackPreview`. It compiles generated TypeScript/JSX modules and renders them in a sandboxed iframe. This is distinct from claiming that the current implementation depends on the Sandpack package.

See [agent runtime](engine/agent.ts), [MCP filesystem tools](context-layer/fs-mcp.ts), [streaming endpoint](conductor/stream-endpoint.ts), [project workspace](design-system-pro/pages/ProjectDetails.tsx) and [preview renderer](design-system-pro/components/workspace/SandpackPreview.tsx).

### Product infrastructure

Supabase-backed project and generation records allow reopening previous work and restoring snapshots. GitHub integration lets users export their generated project. The billing layer implements Stripe subscriptions and credit purchases, token and cost tracking, and usage deductions. Application and execution logs support debugging.

See [project routes](conductor/auth/projects-routes.ts), [GitHub routes](conductor/auth/github-routes.ts), [Figma routes](conductor/auth/figma-routes.ts), [model manager](conductor/model-manager.ts) and [usage billing](conductor/payment/usage-billing.ts).

## Repository map

| Directory | Responsibility |
| --- | --- |
| `design-system-pro/` | React/TypeScript product UI, chat, dashboard, workspace, preview, account and billing screens |
| `conductor/` | Express API, request routing, Figma ingestion, planning, orchestration, streaming, project and payment services |
| `context-layer/` | MCP filesystem tools and Figma data extraction and transformation |
| `engine/` | LangGraph agent execution and tools |
| `base-project/` | React application scaffold and reusable UI primitives for generated projects |
| `supabase/` | Database migration files |
| `docs/` | Architecture notes and historical design decisions |
| `scripts/` | Development and diagnostic utilities |

The internal package name `universal-conductor` refers to the orchestration engine that powers TecBron. The product UI is under `design-system-pro/`.

## Local development

The source is available on the default branch, `core-pipeline-clean`. Node.js 20+ and npm are recommended (the backend Dockerfile uses Node 20).

```bash
git clone --branch core-pipeline-clean https://github.com/gpower-crypto/TecBron.git
cd TecBron
npm install
cd design-system-pro
npm install
cd ..
```

### Configuration

Create a root `.env` containing your own development credentials. Set separate backend and frontend ports explicitly because their default ports can conflict.

```dotenv
PORT=3001
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
GOOGLE_API_KEY=
ENCRYPTION_KEY=
```

The model manager also accepts `GEMINI_API_KEY`. Supply a valid 32-byte hex encryption key for token encryption (generate locally, for example with `openssl rand -hex 32`). Do not commit credentials.

For the corresponding integration flows, configure your own values for:

| Integration | Server-side environment variables |
| --- | --- |
| Figma OAuth | `FIGMA_CLIENT_ID`, `FIGMA_CLIENT_SECRET`, `FIGMA_REDIRECT_URI` |
| GitHub OAuth | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_BUILDER_PRICE_ID`, `STRIPE_CREDIT_TOPUP_PRICE_ID` |

Register local OAuth callback URLs `http://localhost:3001/api/auth/figma/callback` and `http://localhost:3001/api/auth/github/callback` in your own provider applications. Use Stripe test-mode credentials for development. The payment service is initialized by the backend, so configure it before attempting a full startup.

Copy [the frontend environment example](design-system-pro/.env.example) to `design-system-pro/.env.local` and configure:

```dotenv
VITE_API_URL=http://localhost:3001
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Keep model API keys, Supabase service-role keys, OAuth secrets and Stripe secrets out of the frontend and generated application workspaces.

**Database setup:** [supabase-schema.sql](supabase-schema.sql) is a reference schema export, explicitly not a runnable initial migration. [Migration files](supabase/migrations/) contain subsequent changes. A compatible Supabase database, authentication configuration and corresponding policies must be provisioned before exercising authenticated features. A fresh one-command database bootstrap is not supplied by this branch.

### Start the services

From the repository root:

```bash
npm run server
```

In a separate terminal:

```bash
cd design-system-pro
npm run dev
```

Open `http://localhost:3000`. The backend health endpoint is `http://localhost:3001/health`.

Build the two components independently:

```bash
# From the repository root
npm run build
# Frontend
cd design-system-pro
npm run build
```

The [Dockerfile](Dockerfile) provides the backend container build. The repository also includes Railway and Vercel configuration. The commands above are derived from the checked-in scripts and configuration; a clean installation and end-to-end run have not been verified here.

## Implementation status

- Independent application developed across the product UI, backend services, agent pipeline, integrations, billing and cloud infrastructure.
- Previously deployed using Google Cloud, Railway and Vercel; this repository is not presented as a currently hosted demo.
- External providers require credentials and configuration. Real billing activation and production readiness are not claimed.
- The portfolio case study is the available visual architecture walkthrough. No current screenshot or recorded demonstration is bundled in this branch.
- The repository includes historical design notes; use the current package scripts and source files rather than older setup commands in those notes.
- This is a development source release, not a hardened multi-tenant deployment template. Review credential handling, authorization, sandboxing and provider configuration before exposing it publicly as a running service.

