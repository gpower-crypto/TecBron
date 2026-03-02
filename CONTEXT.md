# Universal Conductor - Complete Project Context

> **Last Updated**: 2026-02-24
> **Purpose**: Comprehensive technical documentation for AI agents and developers to understand the complete system architecture, data flows, pipelines, and implementation details.

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [Technology Stack](#technology-stack)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Pipeline System](#pipeline-system)
7. [Agent System](#agent-system)
8. [Logging & Observability](#logging--observability)
9. [File Structure](#file-structure)
10. [Data Flow Diagrams](#data-flow-diagrams)
11. [Known Issues](#known-issues)
12. [Development Workflow](#development-workflow)

---

## Executive Summary

**Universal Conductor** is an AI-powered design-to-code system that converts Figma designs and text prompts into production-ready React applications. It supports two execution pipelines:

- **Quick Pipeline** (text-only): 30-40 seconds per page
- **Full Pipeline** (Figma-based): 300-400+ seconds per page

The system uses:
- **Backend**: Express (TypeScript) on port 3001
- **Frontend**: React + Vite on port 3000
- **AI**: Google Gemini via LangGraph agents
- **Auth**: Supabase (email/password + Google OAuth)
- **Design Input**: Figma OAuth API
- **Deployment**: GitHub sync + Vercel deployment

**Current Status**:
- ✅ Quick pipeline is production-ready
- ⚠️ Full pipeline has critical logging and performance issues
- 🔧 Active development on observability and abort handling

---

## Architecture Overview

### High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │  Dashboard   │  │ProjectDetails│  │   Settings   │         │
│  │   (List)     │  │  (Workspace) │  │   (OAuth)    │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│         │                  │                   │                │
│         └──────────────────┴───────────────────┘                │
│                            │                                     │
│                      SSE Stream + REST APIs                     │
└────────────────────────────┼───────────────────────────────────┘
                             │
┌────────────────────────────┼───────────────────────────────────┐
│                     BACKEND (Express)                           │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Stream Endpoint (SSE)                       │  │
│  │  GET/POST /api/generate/stream                          │  │
│  │  - Handles abort signals                                │  │
│  │  - Progress events                                      │  │
│  │  - File generation events                               │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            │                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           Unified Pipeline Router                        │  │
│  │  - Quick Pipeline (text-only)                           │  │
│  │  - Full Pipeline (Figma-based)                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│           │                              │                      │
│  ┌────────┴─────────┐         ┌─────────┴──────────┐          │
│  │  Quick Builder   │         │   Orchestrator     │          │
│  │  - Direct LLM    │         │   - Flow Mapper    │          │
│  │  - Single pass   │         │   - Build Registry │          │
│  └──────────────────┘         │   - Multi-phase    │          │
│                                └────────────────────┘          │
│                                         │                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Engine Agent (LangGraph)                    │  │
│  │  - LLM: Google Gemini (flash-2.0 → 1.5-pro → 1.5-flash) │  │
│  │  - Tools: FileWrite, FileRead, ListDirectory            │  │
│  │  - Conversation memory (now disabled by default)        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            │                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                 External Services                        │  │
│  │  - Figma API (design data)                              │  │
│  │  - GitHub API (repo creation/push via Octokit)          │  │
│  │  - Vercel API (deployment)                              │  │
│  │  - Supabase (auth, database)                            │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Component Layers

1. **Presentation Layer** (React Frontend)
   - Dashboard: Project list, status badges, delete
   - ProjectDetails: Chat + code viewer + Sandpack preview + version history
   - Settings: Figma + GitHub OAuth management

2. **API Layer** (Express Backend)
   - REST endpoints for CRUD operations
   - SSE streaming endpoint for real-time generation
   - OAuth callback handlers (Figma, GitHub)
   - Middleware: authentication, CORS, rate limiting

3. **Orchestration Layer**
   - Unified Pipeline: Routes to Quick or Full based on input
   - Quick Builder: Direct text-to-code generation
   - Orchestrator: Multi-phase Figma-to-code pipeline
   - Flow Mapper: Analyzes Figma structure, creates execution plan

4. **AI Agent Layer**
   - Engine Agent: LangGraph-based reasoning agent
   - Model Manager: Gemini model fallback chain
   - Tools: File operations, directory listing, code reading
   - Session Management: Conversation history (now optional)

5. **Persistence Layer**
   - Supabase: User profiles, projects, generations, chat messages
   - Filesystem: Workspaces, logs, build registry cache
   - Figma Cache: Design structure skeletons

---

## Technology Stack

### Backend
- **Runtime**: Node.js (TypeScript via `tsx`)
- **Framework**: Express.js
- **Dev**: nodemon (watches `conductor/` and `context-layer/` only)
- **Process Manager**: None (use PM2 or systemd in production)

### Frontend
- **Framework**: React 18+
- **Build Tool**: Vite
- **UI Library**: Custom design system (design-system-pro)
- **Code Preview**: iframe srcdoc + Sucrase (replaced Sandpack)
- **Routing**: React Router

### AI/LLM
- **Provider**: Google Gemini
- **Models**:
  - Primary: `gemini-2.0-flash-exp` (fastest, most capable)
  - Fallback 1: `gemini-1.5-pro` (complex reasoning)
  - Fallback 2: `gemini-1.5-flash` (speed)
- **Framework**: LangGraph (agent orchestration)
- **Streaming**: SSE with `streamUsage: true` enabled

### Database
- **Primary**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (email + OAuth)
- **Storage**: Filesystem for workspace files, Supabase for metadata

### External APIs
- **Figma API**: Design data extraction (OAuth + Personal Access Token)
- **GitHub API**: Repo creation, file pushing via Octokit Git Data API
- **Vercel API**: v13 REST API for deployment

### Development Tools
- **Package Manager**: npm
- **Transpiler**: tsx (TypeScript execution)
- **Linting**: (not configured)
- **Testing**: (not configured)

---

## Database Schema

### Tables

#### `profiles`
```sql
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id),
    figma_token TEXT,
    figma_username TEXT,
    github_token TEXT,
    github_username TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `projects`
```sql
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT CHECK (status IN ('idle', 'generating', 'completed', 'failed')),
    figma_file_key TEXT,
    github_repo TEXT,
    vercel_preview_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `generations`
```sql
CREATE TABLE generations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    pipeline TEXT NOT NULL CHECK (pipeline IN ('quick', 'full')),
    status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
    files_created TEXT[], -- Array of file paths
    sandpack_files JSONB, -- { "/App.tsx": { code: "...", hidden: false }, ... }
    duration_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `chat_messages`
```sql
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `agent_sessions`
```sql
CREATE TABLE agent_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL,
    session_id TEXT NOT NULL,
    messages JSONB NOT NULL, -- Array of { role, content, tool_calls? }
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(project_id, session_id)
);
```

#### `logs`
```sql
CREATE TABLE logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('info', 'action', 'success', 'error', 'journey')),
    message TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Relationships
```
profiles (1) ──< (N) projects
projects (1) ──< (N) generations
projects (1) ──< (N) chat_messages
projects (1) ──< (N) agent_sessions
projects (1) ──< (N) logs
```

---

## API Endpoints

### Authentication
- `GET /auth/figma/authorize` - Redirect to Figma OAuth
- `GET /auth/figma/callback` - OAuth callback handler
- `GET /auth/github/authorize` - Redirect to GitHub OAuth
- `GET /auth/github/callback` - OAuth callback handler (HMAC-signed state)

### Projects
- `GET /api/projects` - List all projects for authenticated user
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `GET /api/projects/:id/generations` - List generations for project
- `GET /api/projects/:id/generations/:version` - Get specific generation
- `GET /api/projects/:id/messages` - Get chat history
- `POST /api/projects/:id/messages` - Save chat message

### Generation (SSE Streaming)
- `GET /api/generate/stream` - Quick generation (query params: prompt, sessionId)
- `POST /api/generate/stream` - Full generation with Figma support
  ```typescript
  Body: {
      prompt: string;
      sessionId: string; // project UUID
      pipeline: 'quick' | 'full';
      figmaFileKey?: string;
      figmaFrameIds?: string[];
  }
  ```

### SSE Event Types
```typescript
// Progress update
{ type: 'progress', message: string }

// Flow plan from Figma analysis
{ type: 'plan', data: { flows: FlowData[], totalFrames: number, estimatedMinutes: number } }

// File generated
{ type: 'file', data: { path: string, content: string } }

// Generation complete
{
    type: 'complete',
    data: {
        success: boolean,
        pipeline: string,
        duration: number,
        filesCreated: string[],
        sandpackFiles: Record<string, { code: string }>,
        repoUrl?: string // if auto-pushed to GitHub
    }
}

// Error occurred
{ type: 'error', message: string }
```

### GitHub Integration
- `POST /api/projects/:id/github/push` - Push code to GitHub
  ```typescript
  Body: {
      repoName: string;
      commitMessage: string;
      files: Record<string, string>; // path -> content
  }
  ```

### Vercel Integration
- `POST /api/projects/:id/vercel/deploy` - Deploy to Vercel
  ```typescript
  Body: {
      projectName: string;
      files: Record<string, string>;
  }
  ```

### Figma
- `GET /api/figma/frames/:fileKey` - Get frame list (triggers background ingestion)

### Sessions
- `DELETE /api/sessions/:sessionId` - Clear agent session history

---

## Pipeline System

### Pipeline Selection Logic

```typescript
// conductor/unified-pipeline.ts
if (pipeline === 'quick' || !figmaFileKey) {
    // Quick Pipeline: text-only generation
    return quickBuilder.generate(prompt, sessionId, workspaceDir, logger, signal);
} else {
    // Full Pipeline: Figma-based generation
    return orchestrator.execute(figmaFileKey, figmaFrameIds, prompt, logger, signal);
}
```

### Quick Pipeline (Text-Only)

**File**: `conductor/quick-builder.ts`

**Flow**:
```
User Prompt
    │
    ├─> Phase 1: Ensure Base Project (1-2s)
    │   └─> Check workspace exists
    │       ├─> Yes: Skip
    │       ├─> Supabase has sandpack_files: Restore
    │       └─> Neither: Copy from base-project template
    │
    ├─> Phase 2: Generate Code (25-30s)
    │   └─> Single agent.run() call
    │       ├─> System prompt with base project structure
    │       ├─> User requirement
    │       └─> LLM generates files using FileWrite tool
    │
    └─> Phase 3: Format for Sandpack (1s)
        └─> Read workspace files
        └─> Convert to Sandpack format { path: { code: string } }
```

**Total Time**: ~30-40 seconds

**Advantages**:
- ✅ Fast: Single LLM call
- ✅ Simple: No multi-phase coordination
- ✅ Reliable: Fewer failure points
- ✅ Lower token cost: ~5-10K tokens per generation

**Limitations**:
- ❌ No design input (text descriptions only)
- ❌ Less structured (no component hierarchy analysis)
- ❌ Quality depends on prompt clarity

**Key Code Sections**:
```typescript
// conductor/quick-builder.ts:84-94
const task = `You are building a React application. User requirement: "${prompt}"
Files already in workspace: ${registry.join(', ')}

Generate or update files to fulfill the requirement. Use FileWrite tool.`;

const result = await agent.run(task, {
    registry,
    sessionId,
    fileKey: 'quick-build',
    onProgress: (msg) => logger.action(msg),
    logger,
    signal,
    disableHistory: true // Each task independent
});
```

---

### Full Pipeline (Figma-Based)

**File**: `conductor/orchestrator.ts`, `conductor/flow-mapper.ts`

**Flow**:
```
Figma Design + User Prompt
    │
    ├─> Phase 0: Figma Ingestion (0-10s, usually cached)
    │   └─> Extract design structure (depth=3)
    │   └─> Cache skeleton to context-layer/cache/figma-{fileKey}/
    │
    ├─> Phase 1: Flow Mapping (20-40s)
    │   ├─> Load skeleton from cache
    │   ├─> Filter to selected frames (if figmaFrameIds provided)
    │   ├─> LLM analyzes frame relationships
    │   └─> Generate execution plan (internal_plan_*.json)
    │
    ├─> Phase 2: Foundation Setup (60-120s first time, 1-2s cached)
    │   ├─> Check workspace exists
    │   ├─> If not: Copy base-project template
    │   ├─> npm install (SYNCHRONOUS, blocks everything)
    │   └─> Setup routing shell (App.tsx, Router)
    │
    ├─> Phase 3: Execute Plan (150-250s depending on complexity)
    │   │
    │   └─> For each frame in plan:
    │       ├─> 3.1: Fetch Deep Node (Figma API, 1-2s)
    │       │   └─> GET /v1/files/{fileKey}/nodes?ids={frameId}&depth=3
    │       │
    │       ├─> 3.2: Deduce Hierarchy (LLM, 10-20s)
    │       │   └─> agent.run("Analyze this Figma JSON, create component tree")
    │       │
    │       ├─> 3.3: Ensure Primitives (10-15s each)
    │       │   └─> For Button, Card, Input, etc.:
    │       │       ├─> Check if exists in registry
    │       │       ├─> If not: npm install shadcn component
    │       │       └─> Register in build registry
    │       │
    │       ├─> 3.4: Build Components (10-20s per component)
    │       │   └─> For each custom component in hierarchy:
    │       │       ├─> agent.run("Build {ComponentName} using Figma data")
    │       │       ├─> Write to src/components/{name}.tsx
    │       │       └─> Register in build registry
    │       │
    │       ├─> 3.5: Build Page (15-25s)
    │       │   └─> agent.run("Build page importing all components")
    │       │   └─> Write to src/pages/{PageName}.tsx
    │       │
    │       └─> 3.6: Update Routing (5-10s)
    │           └─> agent.run("Add route to App.tsx")
    │           └─> Update src/App.tsx with new route
    │
    └─> Phase 4: Wire Routes (5-10s)
        └─> Final pass to ensure all routes connected
```

**Total Time**: ~300-400+ seconds for 1 page with 3 components

**Advantages**:
- ✅ Design fidelity: Uses actual Figma structure
- ✅ Structured: Component hierarchy planning
- ✅ Reusability: Build registry tracks created components
- ✅ Extensibility: Can add more phases (testing, optimization)

**Limitations**:
- ❌ Slow: 6+ LLM calls per frame
- ❌ Complex: Many failure points (API, LLM, npm install)
- ❌ Expensive: ~50-100K tokens per generation
- ❌ Synchronous npm install blocks everything

**Key Code Sections**:

```typescript
// conductor/orchestrator.ts:160-197 - Main execution loop
for (const flow of plan.flows) {
    if (signal?.aborted) throw new Error("Aborted");

    try {
        await this.buildFrame(flow, figmaToken, workspaceDir, logger, signal);
    } catch (error) {
        logger.error(`Frame ${flow.frameName} failed. Continuing...`);
        // Continue with next frame
    }
}

// conductor/orchestrator.ts:199-294 - buildFrame method
async buildFrame(flow, figmaToken, workspaceDir, logger, signal) {
    // 1. Fetch deep node
    const deepNode = await fetchDeepNode(figmaFileKey, frameId, figmaToken);

    // 2. Deduce hierarchy
    const hierarchy = await agent.run("Analyze Figma JSON...", { ... });

    // 3. Ensure primitives
    for (const primitive of ['Button', 'Card', 'Input']) {
        await this.ensurePrimitive(primitive, ...);
    }

    // 4. Build components
    for (const component of customComponents) {
        await this.buildComponent(component, deepNode, ...);
    }

    // 5. Build page
    await this.buildPage(pageName, components, deepNode, ...);

    // 6. Update routing
    await agent.run("Add route to App.tsx", { ... });
}
```

**Bottleneck Analysis**:
| Phase | Time | Blocking | Parallelizable? |
|-------|------|----------|-----------------|
| Figma Ingestion | 0-10s (cached) | Yes | No (API sequential) |
| Flow Mapping | 20-40s | Yes | No (single LLM call) |
| Foundation (npm install) | 60-120s | **YES** | **YES** (can be async) |
| Fetch Deep Node | 1-2s per frame | Yes | **YES** (frames independent) |
| Deduce Hierarchy | 10-20s per frame | Yes | No (needed for next steps) |
| Ensure Primitives | 10-15s per frame | Yes | **YES** (primitives independent) |
| Build Components | 10-20s per component | Yes | **YES** (components can be parallel) |
| Build Page | 15-25s per page | Yes | No (needs components done) |
| Update Routing | 5-10s per page | Yes | No (sequential file edits) |

**Optimization Opportunities**:
1. ⚡ **Make npm install async**: Don't block generation on package installation
2. ⚡ **Parallelize frame fetching**: Fetch all deep nodes upfront in parallel
3. ⚡ **Parallelize component building**: Build independent components concurrently
4. ⚡ **Cache Figma data more aggressively**: Store deep node data in cache

---

### Pipeline Comparison Table

| Feature | Quick Pipeline | Full Pipeline |
|---------|---------------|---------------|
| **Input** | Text prompt only | Figma design + prompt |
| **Time** | 30-40 seconds | 300-400+ seconds |
| **Steps** | 1 LLM call | 6+ LLM calls per frame |
| **Token Cost** | ~5-10K tokens | ~50-100K tokens |
| **$ Cost per page** | ~$0.02-0.05 | ~$0.20-0.50 |
| **Design Fidelity** | Prompt-dependent | High (from Figma) |
| **Component Reuse** | Manual | Automatic (registry) |
| **Retry Logic** | None | Up to 2 retries |
| **Recursion Limit** | 30 | 150 |
| **History Tracking** | Disabled | Disabled |
| **Status** | ✅ Production-ready | ⚠️ Needs optimization |

---

## Agent System

### Engine Agent Architecture

**File**: `engine/agent.ts`

The Engine Agent is a LangGraph-based reasoning agent that can use tools to accomplish tasks.

**Core Components**:

1. **Model Manager** (`conductor/model-manager.ts`)
   - Manages model fallback chain
   - Primary: `gemini-2.0-flash-exp` (fastest, best)
   - Fallback 1: `gemini-1.5-pro` (complex reasoning)
   - Fallback 2: `gemini-1.5-flash` (speed)
   - Configuration: `streamUsage: true` (enables token tracking)

2. **Tools** (`engine/tools.ts`)
   ```typescript
   - FileWrite: Write content to file
   - FileRead: Read file content
   - ListDirectory: List files in directory
   ```

3. **System Prompt** (`engine/agent.ts:98-103`)
   ```typescript
   const systemMsg = new SystemMessage(`You are a helpful code generation assistant.
   Current workspace: ${process.cwd()}/workspaces/{sessionId}
   Available files: ${context.registry?.join(', ') || 'none yet'}

   Use the FileWrite tool to create/update files.
   Use FileRead to read existing files.
   Use ListDirectory to see what files exist.`);
   ```

4. **Conversation History** (`engine/agent.ts:85-112`)
   ```typescript
   const disableHistory = context.disableHistory ?? true; // DEFAULT: disabled
   const sessionId = context.sessionId || 'default';

   let history: BaseMessage[] = [];
   if (!disableHistory) {
       history = await this.sessionService.loadSession(
           this.projectId,
           sessionId
       );
   }
   ```

   **⚠️ IMPORTANT**: History is **disabled by default** to prevent token accumulation. Each task starts fresh.

5. **Execution Loop** (`engine/agent.ts:114-198`)
   ```typescript
   const fullMessages = [systemMsg, ...history, new HumanMessage(task)];

   const result = await agentExecutor.invoke(
       { messages: fullMessages },
       {
           callbacks: [progressHandler],
           signal: context.signal,
           recursionLimit: 150
       }
   );

   // Log journey data
   context.logger.journey({
       task: task.substring(0, 50),
       sessionId,
       historyLength: history.length,
       fullJourney: result.messages.map(m => ({
           role: m.getType(),
           content: m.content.substring(0, 200),
           tool_calls: m.tool_calls
       }))
   });
   ```

6. **Abort Handling** (`engine/agent.ts:260-299`)
   ```typescript
   catch (error: any) {
       if (error.name === "AbortError") {
           console.log("⚠️  Generation aborted - saving partial history");

           const partialHistory = [...history];
           partialHistory.push(new HumanMessage(task));

           if (result?.messages?.length > 0) {
               partialHistory.push(new AIMessage(
                   typeof result.messages[result.messages.length - 1].content === 'string'
                       ? result.messages[result.messages.length - 1].content
                       : "[incomplete]"
               ));
           }

           // Save to database
           if (this.projectId && partialHistory.length > 0) {
               await this.sessionService.saveSession(
                   this.projectId,
                   sessionId,
                   partialHistory
               );
           }

           throw error; // Re-throw after saving
       }
       // ... retry logic for other errors
   }
   ```

### Agent Session Management

**File**: `conductor/services/agent-session.service.ts`

```typescript
class AgentSessionService {
    // Load conversation history from database
    async loadSession(projectId: string, sessionId: string): Promise<BaseMessage[]> {
        const { data, error } = await this.supabase
            .from('agent_sessions')
            .select('messages')
            .eq('project_id', projectId)
            .eq('session_id', sessionId)
            .single();

        if (error || !data) return [];

        return data.messages.map(msg =>
            msg.role === 'human'
                ? new HumanMessage(msg.content)
                : new AIMessage(msg.content)
        );
    }

    // Save conversation history to database
    async saveSession(projectId: string, sessionId: string, messages: BaseMessage[]) {
        const serialized = messages.map(msg => ({
            role: msg instanceof HumanMessage ? 'human' : 'assistant',
            content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
            tool_calls: msg.tool_calls || []
        }));

        await this.supabase
            .from('agent_sessions')
            .upsert({
                project_id: projectId,
                session_id: sessionId,
                messages: serialized,
                updated_at: new Date().toISOString()
            }, {
                onConflict: 'project_id,session_id'
            });
    }

    // Delete session history
    async deleteSession(projectId: string, sessionId: string) {
        await this.supabase
            .from('agent_sessions')
            .delete()
            .eq('project_id', projectId)
            .eq('session_id', sessionId);
    }
}
```

### Rate Limiting

**File**: `engine/agent.ts:44-53`

```typescript
private minDelayMs: number = 2000; // 2 second delay between API calls
private lastCallTime: number = 0;

private async rateLimit() {
    const now = Date.now();
    const timeSinceLastCall = now - this.lastCallTime;
    if (timeSinceLastCall < this.minDelayMs) {
        const delay = this.minDelayMs - timeSinceLastCall;
        console.log(`⏱️  Rate limiting: waiting ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
    }
    this.lastCallTime = Date.now();
}
```

**⚠️ Issue**: Fixed 2-second delay always applied, even if not needed. Should be adaptive based on actual rate limit headers.

---

## Logging & Observability

### Logging Architecture

**File**: `conductor/utils/logger.ts`

The logging system has two layers:
1. **Console + Filesystem**: Immediate, always enabled
2. **Database**: Buffered, requires `projectId`

#### Logger Class

```typescript
class Logger {
    private projectId?: string;
    private sessionId: string;
    private logFile: string; // logs/conductor-{timestamp}.log OR logs/session-{sessionId}.log
    private persistenceService?: LogPersistenceService;

    constructor(context: string, sessionId: string, projectId?: string) {
        this.sessionId = sessionId;
        this.projectId = projectId;

        // Choose log file location
        if (sessionId && sessionId !== 'conductor') {
            this.logFile = path.join(logsDir, `session-${sessionId}.log`);
        } else {
            this.logFile = path.join(logsDir, `conductor-${new Date().toISOString()}.log`);
        }

        // Initialize persistence if projectId provided
        if (projectId) {
            this.persistenceService = new LogPersistenceService(projectId);
        }
    }

    // Log methods
    info(message: string) {
        this.log('INFO', message, '💡');
    }

    action(message: string) {
        this.log('ACTION', message, '🔧');
    }

    success(message: string) {
        this.log('SUCCESS', message, '✅');
    }

    error(message: string) {
        this.log('ERROR', message, '❌');
    }

    // ⚠️ ISSUE: Journey logs to filesystem ONLY, not database
    journey(data: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [JOURNEY] ${JSON.stringify(data, null, 2)}`;
        console.log(`\x1b[35m🧠 Agent Journey:\x1b[0m`);
        console.log(JSON.stringify(data, null, 2));
        fs.appendFileSync(this.logFile, logEntry + "\n");
        // ❌ Missing: this.persistenceService?.saveLogs(...)
    }

    private log(level: string, message: string, icon: string) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${level}] ${message}`;

        // 1. Console output
        console.log(`${icon} ${message}`);

        // 2. Filesystem
        fs.appendFileSync(this.logFile, logEntry + "\n");

        // 3. Database (buffered)
        if (this.persistenceService) {
            this.persistenceService.addLog(level, message);
        }
    }

    // Flush buffered logs to database
    async cleanup() {
        if (this.persistenceService) {
            await this.persistenceService.flushLogs();
        }
    }
}
```

#### Log Persistence Service

**File**: `conductor/utils/log-persistence.ts`

```typescript
class LogPersistenceService {
    private projectId: string;
    private buffer: LogEntry[] = [];
    private readonly BATCH_SIZE = 50;
    private readonly FLUSH_INTERVAL = 5000; // 5 seconds
    private flushTimer: NodeJS.Timeout;

    constructor(projectId: string) {
        this.projectId = projectId;

        // Auto-flush every 5 seconds
        this.flushTimer = setInterval(() => this.flushLogs(), this.FLUSH_INTERVAL);
    }

    addLog(level: string, message: string, metadata?: any) {
        this.buffer.push({
            project_id: this.projectId,
            level,
            message,
            metadata: metadata || null,
            created_at: new Date().toISOString()
        });

        // Flush if buffer full
        if (this.buffer.length >= this.BATCH_SIZE) {
            this.flushLogs();
        }
    }

    async flushLogs() {
        if (this.buffer.length === 0) return;

        const logsToSave = [...this.buffer];
        this.buffer = [];

        try {
            const { error } = await supabase
                .from('logs')
                .insert(logsToSave);

            if (error) {
                console.error('Failed to persist logs:', error);
                // Re-add to buffer on failure
                this.buffer.unshift(...logsToSave);
            }
        } catch (err) {
            console.error('Log persistence error:', err);
            this.buffer.unshift(...logsToSave);
        }
    }

    cleanup() {
        clearInterval(this.flushTimer);
        return this.flushLogs(); // Final flush
    }
}
```

### Known Logging Issues

#### Issue 1: Journey Logs Don't Reach Database
**Severity**: HIGH
**File**: `conductor/utils/logger.ts:163-171`

**Problem**: The `journey()` method only writes to filesystem, not to database persistence service.

**Impact**:
- Agent reasoning trails lost after cleanup
- Internal LLM process invisible
- Session logs only show 1-line entries

**Fix**: Add persistence call
```typescript
journey(data: any) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [JOURNEY] ${JSON.stringify(data, null, 2)}`;
    console.log(`\x1b[35m🧠 Agent Journey:\x1b[0m`);
    console.log(JSON.stringify(data, null, 2));
    fs.appendFileSync(this.logFile, logEntry + "\n");

    // FIX: Add persistence
    if (this.persistenceService) {
        this.persistenceService.addLog('journey', 'Agent journey', data);
    }
}
```

#### Issue 2: Cleanup Never Called on Abort
**Severity**: HIGH
**File**: `conductor/stream-endpoint.ts:159-169` (GET), `conductor/stream-endpoint.ts:329-362` (POST)

**Problem**: When user clicks "Stop", abort handler exits without calling `sessionLogger.cleanup()`.

**Impact**:
- Buffered logs (up to 50 items or 5s worth) are lost
- Database never receives the final batch
- Partial generation logs invisible

**Fix**: Add cleanup before exit
```typescript
catch (error: any) {
    // Flush logs before exiting
    await sessionLogger.cleanup();

    if (error.name !== "AbortError" && !res.writableEnded) {
        serverEnded = true;
        sendEvent(res, { type: "error", message: error.message });
        res.end();
    }
}
```

#### Issue 3: GET Endpoint Has No projectId
**Severity**: MEDIUM
**File**: `conductor/stream-endpoint.ts:69-72`

**Problem**: GET endpoint creates logger without projectId, so database persistence is disabled entirely.

```typescript
// GET endpoint - NO projectId
const sessionLogger = new Logger("conductor", sessionId);

// POST endpoint - HAS projectId
const sessionLogger = new Logger("conductor", sessionId, sessionId);
```

**Fix**: Add projectId parameter to GET endpoint
```typescript
const sessionLogger = new Logger("conductor", sessionId, sessionId);
```

---

## File Structure

```
universal-conductor/
├── conductor/                    # Backend Express server
│   ├── server.ts                # Main Express app, route mounting
│   ├── stream-endpoint.ts       # SSE streaming endpoints (GET/POST)
│   ├── api.ts                   # API layer (calls orchestrator/quick-builder)
│   ├── orchestrator.ts          # Full pipeline orchestrator (916 lines)
│   ├── unified-pipeline.ts      # Router between quick/full pipelines
│   ├── quick-builder.ts         # Quick pipeline (text-only, 616 lines)
│   ├── flow-mapper.ts           # Figma analysis & plan generation
│   ├── figma-ingester.ts        # Figma API data extraction
│   ├── model-manager.ts         # Gemini model fallback chain
│   │
│   ├── auth/                    # Authentication & OAuth
│   │   ├── figma-routes.ts      # Figma OAuth handlers
│   │   ├── figma-api.ts         # Figma API endpoints (frame list)
│   │   ├── github-routes.ts     # GitHub OAuth + push logic
│   │   ├── projects-routes.ts   # Project CRUD endpoints
│   │   └── vercel-routes.ts     # Vercel deployment endpoints
│   │
│   ├── services/
│   │   ├── agent-session.service.ts  # Agent conversation persistence
│   │   └── chat-message.service.ts   # Chat message CRUD
│   │
│   └── utils/
│       ├── logger.ts            # Logging system (console + filesystem + DB)
│       ├── log-persistence.ts   # Database log buffering/flushing
│       └── session-logger.ts    # Session-specific logging (wraps logger)
│
├── engine/                      # AI Agent system
│   ├── agent.ts                 # LangGraph agent (559 lines)
│   └── tools.ts                 # Agent tools (FileWrite, FileRead, ListDirectory)
│
├── context-layer/               # Caching & data extraction
│   ├── figma-extractor.ts       # Figma design structure extraction
│   ├── logger.ts                # Simple logger (used by context-layer)
│   └── cache/                   # Figma skeleton cache
│       └── figma-{fileKey}/
│           └── skeleton.json
│
├── design-system-pro/           # React frontend (Vite)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx         # Project list
│   │   │   ├── ProjectDetails.tsx    # Workspace (chat + code + preview)
│   │   │   └── Settings.tsx          # OAuth connections
│   │   │
│   │   ├── components/
│   │   │   └── workspace/
│   │   │       ├── SandpackPreview.tsx      # iframe srcdoc + Sucrase preview
│   │   │       └── VersionHistoryPanel.tsx  # Generation history slider
│   │   │
│   │   └── hooks/
│   │       └── useGenerateStream.ts  # SSE streaming hook + abort()
│   │
│   ├── vite.config.ts
│   ├── vercel.json              # SPA rewrites for Vercel hosting
│   └── package.json
│
├── workspaces/                  # Generated code workspaces (persistent)
│   ├── {projectId}/             # One workspace per project
│   │   ├── src/
│   │   │   ├── App.tsx
│   │   │   ├── components/
│   │   │   └── pages/
│   │   ├── package.json
│   │   └── ... (React project files)
│
├── output/                      # Internal plans & build registry
│   └── internal_plan_{fileKey}.json
│
├── logs/                        # Session & conductor logs
│   ├── conductor-{timestamp}.log
│   └── session-{projectId}.log
│
├── cache/                       # Figma frame list cache (1hr TTL)
│   └── figma/
│       └── {fileKey}-structure.json
│
├── base-project/                # Template React project
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── scripts/                     # CLI utilities
│   ├── ingest-figma.ts          # Manual Figma ingestion (old, kept for testing)
│   └── test-*.ts                # Various test scripts
│
├── .env                         # Environment variables
├── package.json                 # Backend dependencies
├── tsconfig.json
├── nodemon.json                 # Auto-restart config (watches conductor/, context-layer/)
├── supabase-schema.sql          # Database schema
├── MEMORY.md                    # Project memory (AI agent notes)
└── CONTEXT.md                   # This file (complete documentation)
```

---

## Data Flow Diagrams

### Quick Pipeline Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER: Types prompt "Build a login page"                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: useGenerateStream hook                                │
│   - POST /api/generate/stream                                   │
│   - Body: { prompt, sessionId, pipeline: 'quick' }             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: stream-endpoint.ts (POST handler)                      │
│   1. Authenticate user                                          │
│   2. Create Logger(sessionId, projectId)                       │
│   3. Setup abort handler (res.on('close'))                     │
│   4. Call api.generate({ prompt, sessionId, pipeline: 'quick' })│
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ API LAYER: conductor/api.ts                                     │
│   - Forwards to quickBuilder.generate()                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ QUICK BUILDER: conductor/quick-builder.ts                       │
│                                                                 │
│   Phase 1: Ensure Base Project (1-2s)                         │
│   ├─> Check workspaces/{sessionId}/ exists                     │
│   └─> If not: Copy from base-project/                          │
│                                                                 │
│   Phase 2: Generate Code (25-30s)                              │
│   ├─> agent.run(task, {                                        │
│   │      registry: existingFiles[],                            │
│   │      sessionId,                                            │
│   │      onProgress: (msg) => logger.action(msg),              │
│   │      disableHistory: true                                  │
│   │   })                                                        │
│   │                                                             │
│   └─> Agent uses FileWrite tool to create:                     │
│        - src/pages/Login.tsx                                   │
│        - src/components/LoginForm.tsx                          │
│        - Updates App.tsx with route                            │
│                                                                 │
│   Phase 3: Format for Sandpack (1s)                            │
│   └─> Read all files, return { path: { code: string } }        │
│                                                                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STREAM ENDPOINT: Send completion event                          │
│   - SSE event: { type: 'complete', data: { sandpackFiles } }   │
│   - Auto-push to GitHub (if authenticated)                      │
│   - Save generation record to database                          │
│   - Call logger.cleanup() to flush logs                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: Receives completion                                   │
│   - Display "Generation complete" toast                         │
│   - Load sandpackFiles into code viewer                         │
│   - Render preview in iframe                                    │
│   - Show "Synced to GitHub" if repoUrl present                 │
└─────────────────────────────────────────────────────────────────┘
```

### Full Pipeline Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER: Selects Figma frames + prompt "Build dashboard"          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: useGenerateStream hook                                │
│   - POST /api/generate/stream                                   │
│   - Body: {                                                     │
│       prompt,                                                   │
│       sessionId,                                                │
│       pipeline: 'full',                                         │
│       figmaFileKey: 'abc123',                                   │
│       figmaFrameIds: ['10:23', '10:45']                         │
│     }                                                           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: stream-endpoint.ts (POST handler)                      │
│   1. Authenticate user                                          │
│   2. Fetch figma_token from profiles table                      │
│   3. Create Logger(sessionId, projectId)                       │
│   4. Call api.generate({                                        │
│        prompt, sessionId,                                       │
│        pipeline: 'full',                                        │
│        figmaFileKey,                                            │
│        figmaFrameIds,                                           │
│        figmaToken                                               │
│      })                                                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ UNIFIED PIPELINE: conductor/unified-pipeline.ts                 │
│   if (pipeline === 'full' && figmaFileKey) {                   │
│       return orchestrator.execute(...)                          │
│   }                                                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ ORCHESTRATOR: conductor/orchestrator.ts                         │
│                                                                 │
│   Phase 0: Figma Ingestion (0-10s, usually cached)            │
│   ├─> figmaIngester.ingestFigmaFile(fileKey, token)           │
│   └─> Saves to context-layer/cache/figma-{fileKey}/skeleton.json│
│                                                                 │
│   Phase 1: Flow Mapping (20-40s)                               │
│   ├─> flowMapper.analyze(fileKey, prompt, figmaFrameIds, token)│
│   ├─> LLM analyzes skeleton, filters to selected frames        │
│   ├─> Returns plan: { flows: [{ frameId, frameName, path }] } │
│   └─> Save to output/internal_plan_{fileKey}.json             │
│   └─> SSE event: { type: 'plan', data: { flows, totalFrames } }│
│                                                                 │
│   Phase 2: Foundation Setup (60-120s first time, cached)       │
│   ├─> Check workspaces/{sessionId}/ exists                     │
│   ├─> If not: Copy base-project/ template                      │
│   ├─> npm install (SYNCHRONOUS - blocks everything)           │
│   └─> agent.run("Setup routing shell in App.tsx")             │
│                                                                 │
│   Phase 3: Execute Plan (150-250s)                             │
│   └─> For each flow in plan.flows:                             │
│       │                                                         │
│       ├─> 3.1: Fetch Deep Node (1-2s)                          │
│       │   └─> Figma API: GET /v1/files/{fileKey}/nodes         │
│       │                                                         │
│       ├─> 3.2: Deduce Hierarchy (10-20s)                       │
│       │   └─> agent.run("Analyze Figma JSON, create tree")    │
│       │                                                         │
│       ├─> 3.3: Ensure Primitives (10-15s)                      │
│       │   └─> For Button, Card, Input:                         │
│       │       ├─> Check build registry                         │
│       │       ├─> If missing: npx shadcn add {primitive}       │
│       │       └─> Register in registry                         │
│       │                                                         │
│       ├─> 3.4: Build Components (10-20s each)                  │
│       │   └─> For each custom component:                       │
│       │       ├─> agent.run("Build {Component} with Figma")   │
│       │       ├─> FileWrite src/components/{Component}.tsx    │
│       │       ├─> Register in registry                         │
│       │       └─> SSE event: { type: 'file', data: {...} }    │
│       │                                                         │
│       ├─> 3.5: Build Page (15-25s)                             │
│       │   ├─> agent.run("Build page with all components")     │
│       │   ├─> FileWrite src/pages/{Page}.tsx                  │
│       │   └─> SSE event: { type: 'file', data: {...} }        │
│       │                                                         │
│       └─> 3.6: Update Routing (5-10s)                          │
│           └─> agent.run("Add route to App.tsx")               │
│                                                                 │
│   Phase 4: Wire Routes (5-10s)                                 │
│   └─> Final pass to connect all routes                         │
│                                                                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STREAM ENDPOINT: Send completion event                          │
│   - SSE event: { type: 'complete', data: {                     │
│       sandpackFiles,                                            │
│       filesCreated: ['src/pages/Dashboard.tsx', ...],          │
│       duration: 287000,                                         │
│       repoUrl: 'https://github.com/user/repo' (if pushed)      │
│     }}                                                          │
│   - Auto-push to GitHub (if authenticated)                      │
│   - Save generation record to database                          │
│   - Call logger.cleanup() to flush logs                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: Receives completion                                   │
│   - Display "Generation complete" toast                         │
│   - Load sandpackFiles into code viewer                         │
│   - Render preview in iframe                                    │
│   - Show "Synced to GitHub" if repoUrl present                 │
└─────────────────────────────────────────────────────────────────┘
```

### Abort Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ USER: Clicks "Stop" button during generation                    │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: useGenerateStream hook                                │
│   - abortController.abort()                                     │
│   - Closes EventSource (SSE stream)                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: stream-endpoint.ts                                     │
│   - res.on('close') fires                                       │
│   - abortController.abort() called                              │
│   - signal.aborted = true                                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ ORCHESTRATOR / QUICK BUILDER                                    │
│   - Checks signal.aborted in main loop                          │
│   - Throws AbortError                                           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ ENGINE AGENT: agent.ts                                          │
│   - catch (error) handler detects AbortError                    │
│   - Saves partial conversation history:                         │
│     ├─> Captures messages so far                               │
│     ├─> Adds incomplete AIMessage                              │
│     └─> sessionService.saveSession(projectId, sessionId, ...)  │
│   - Re-throws AbortError                                        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ STREAM ENDPOINT: catch block                                    │
│   - Detects AbortError                                          │
│   - ⚠️ ISSUE: cleanup() NEVER CALLED                           │
│   - Silently exits (no error sent to client)                   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: Stream closed                                         │
│   - Shows "Generation stopped" message                          │
│   - Displays partial results (if any files generated)          │
└─────────────────────────────────────────────────────────────────┘

⚠️ KNOWN ISSUE: Buffered logs (up to 50 items or 5s worth) are lost
because sessionLogger.cleanup() is never called in abort path.
```

---

## Known Issues

### Critical (P0)

1. **Journey Logs Not Persisted to Database**
   - **File**: `conductor/utils/logger.ts:163-171`
   - **Impact**: Agent reasoning trails are lost after cleanup
   - **Fix**: Add `persistenceService.addLog()` call in `journey()` method

2. **Abort Handler Doesn't Call Cleanup**
   - **File**: `conductor/stream-endpoint.ts:159-169` (GET), `329-362` (POST)
   - **Impact**: Buffered logs (up to 50 items) are lost when user stops generation
   - **Fix**: Call `await sessionLogger.cleanup()` before exiting abort path

3. **GET Endpoint Has No Database Persistence**
   - **File**: `conductor/stream-endpoint.ts:69-72`
   - **Impact**: Quick pipeline logs never reach database
   - **Fix**: Pass `projectId` to Logger constructor

4. **Missing onError Callbacks in Orchestrator**
   - **File**: `conductor/orchestrator.ts` (multiple agent.run() calls)
   - **Impact**: Errors in agent execution not propagated to frontend
   - **Fix**: Pass `onError: (err) => logger.error(err.message)` to all agent.run()

### High (P1)

5. **Hardcoded 60-Second Delay in Flow Mapper**
   - **File**: `conductor/flow-mapper.ts:144`
   - **Impact**: Blocks flow mapping for 60+ seconds
   - **Fix**: Implement exponential backoff based on actual rate limit headers

6. **Fixed 2-Second Rate Limiting**
   - **File**: `engine/agent.ts:44-53`
   - **Impact**: Always waits 2s between calls even if not needed
   - **Fix**: Make adaptive based on previous response headers

7. **Synchronous File Operations Block Agent**
   - **File**: `engine/tools.ts:37,67,85`
   - **Impact**: Network latency + filesystem latency = cumulative delays
   - **Fix**: Convert to `fs.promises` (async operations)

8. **npm Install is Synchronous and Unbounded**
   - **File**: `conductor/orchestrator.ts` (Foundation setup)
   - **Impact**: Blocks entire pipeline for 60-120 seconds
   - **Fix**: Run in background, continue with other tasks

9. **Unencrypted Figma Tokens in Database**
   - **File**: `conductor/auth/figma-routes.ts:118`
   - **Impact**: Database breach exposes all user tokens
   - **Fix**: Use database-side encryption or external secrets manager

### Medium (P2)

10. **Dual Registry System (Disk + Database)**
    - **File**: `conductor/orchestrator.ts`
    - **Impact**: Sync issues between filesystem and database
    - **Fix**: Use single source of truth (prefer database)

11. **No Timeout Protection on LLM Calls**
    - **Impact**: Generations can hang indefinitely
    - **Fix**: Add AbortSignal timeout to all fetch/LLM calls

12. **Inconsistent Error Handling**
    - **Impact**: Some errors silently caught, some thrown, some logged
    - **Fix**: Standardize error handling pattern across codebase

13. **Hardcoded localhost URLs**
    - **File**: `conductor/orchestrator.ts:787`
    - **Impact**: Won't work in production (Railway, Vercel)
    - **Fix**: Use environment-based BASE_URL variable

14. **No Input Validation**
    - **Impact**: Invalid Figma file keys, malformed prompts can cause crashes
    - **Fix**: Add Zod schemas for request validation

---

## Development Workflow

### Initial Setup

```bash
# 1. Clone repository
git clone <repo-url>
cd universal-conductor

# 2. Install backend dependencies
npm install

# 3. Install frontend dependencies
cd design-system-pro
npm install
cd ..

# 4. Setup environment variables
cp .env.example .env
# Edit .env with your keys:
# - GOOGLE_API_KEY (Gemini)
# - SUPABASE_URL
# - SUPABASE_SERVICE_ROLE_KEY
# - FIGMA_CLIENT_ID / FIGMA_CLIENT_SECRET
# - GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET
# - VERCEL_ACCESS_TOKEN

# 5. Setup database schema
# Go to Supabase SQL editor
# Run contents of supabase-schema.sql

# 6. Add GitHub OAuth columns (if not already added)
# Run in Supabase SQL editor:
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS github_token TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS github_username TEXT;
```

### Running Development Servers

```bash
# Terminal 1: Backend (port 3001)
npm run dev
# Uses nodemon, watches conductor/ and context-layer/

# Terminal 2: Frontend (port 3000)
cd design-system-pro
npm run dev
# Uses Vite HMR

# Access:
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001
```

### File Watching

**Nodemon Config** (`nodemon.json`):
```json
{
  "watch": ["conductor", "context-layer"],
  "ext": "ts,js,json",
  "exec": "npx tsx conductor/server.ts"
}
```

**⚠️ Important**: Changes to `engine/` directory do NOT trigger auto-restart. Must manually restart server after modifying agent code.

### Testing Generation

```bash
# Quick Pipeline (text-only)
curl -X POST http://localhost:3001/api/generate/stream \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Build a login page with email and password fields",
    "sessionId": "test-session-123",
    "pipeline": "quick"
  }'

# Full Pipeline (Figma-based)
curl -X POST http://localhost:3001/api/generate/stream \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Build the dashboard",
    "sessionId": "test-session-456",
    "pipeline": "full",
    "figmaFileKey": "abc123xyz",
    "figmaFrameIds": ["10:23", "10:45"]
  }'
```

### Debugging

#### View Logs
```bash
# Backend console logs
# Shows in Terminal 1 where npm run dev is running

# Session logs (per-project)
cat logs/session-{projectId}.log

# Conductor logs (all sessions)
cat logs/conductor-{timestamp}.log

# Database logs (requires Supabase query)
# Frontend: Settings → Database → SQL Editor
SELECT * FROM logs WHERE project_id = 'uuid' ORDER BY created_at DESC LIMIT 100;
```

#### Check Agent Session History
```bash
# View conversation history for a session
curl http://localhost:3001/api/sessions/default

# Clear session history
curl -X DELETE http://localhost:3001/api/sessions/default
```

#### Inspect Figma Cache
```bash
# View cached skeleton
cat context-layer/cache/figma-{fileKey}/skeleton.json

# View frame list cache
cat cache/figma/{fileKey}-structure.json

# Clear cache (force re-ingestion)
rm -rf context-layer/cache/figma-{fileKey}/
rm cache/figma/{fileKey}-structure.json
```

#### Monitor Workspace Files
```bash
# List files in workspace
ls -la workspaces/{projectId}/src/

# View generated file
cat workspaces/{projectId}/src/pages/Dashboard.tsx

# Check if npm packages installed
ls workspaces/{projectId}/node_modules/
```

### Common Operations

#### Reset a Project Workspace
```bash
# Delete workspace directory
rm -rf workspaces/{projectId}/

# Next generation will recreate from base-project template
```

#### Manually Run Figma Ingestion
```bash
# Using old CLI script (hardcoded FILE_KEY)
npx tsx scripts/ingest-figma.ts

# Or trigger via API (better - uses dynamic fileKey)
curl http://localhost:3001/api/figma/frames/{fileKey}
```

#### Test Model Fallback Chain
```typescript
// conductor/model-manager.ts
// Temporarily set primary model to invalid name to test fallback
getBestModel() {
    return 'gemini-invalid-model'; // Should fallback to 1.5-pro
}
```

#### Manually Save Logs to Database
```bash
# Trigger cleanup (flush buffered logs)
# In code, call:
await logger.cleanup();

# Or wait 5 seconds for auto-flush
```

### Git Workflow

```bash
# Current branch
git status

# Create feature branch
git checkout -b feature/your-feature-name

# Commit changes
git add .
git commit -m "feat: description of changes"

# Push to remote
git push origin feature/your-feature-name

# Create PR (using GitHub CLI)
gh pr create --title "Feature: Your Feature" --body "Description..."
```

### Deployment

#### Railway (Backend)

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Link project
railway link

# Deploy
railway up

# Set environment variables in Railway dashboard
# Add persistent volume at /projects for workspaces/
```

#### Vercel (Frontend)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy frontend
cd design-system-pro
vercel

# Set environment variables in Vercel dashboard
# - VITE_API_URL (Railway backend URL)
# - VITE_SUPABASE_URL
# - VITE_SUPABASE_ANON_KEY
```

---

## Environment Variables

### Backend (.env)

```bash
# Server
PORT=3001
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000

# AI
GOOGLE_API_KEY=your_gemini_api_key

# Database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Figma OAuth
FIGMA_CLIENT_ID=your_figma_client_id
FIGMA_CLIENT_SECRET=your_figma_client_secret
FIGMA_REDIRECT_URI=http://localhost:3001/auth/figma/callback
FIGMA_API_KEY=your_personal_access_token # Fallback if OAuth token missing

# GitHub OAuth
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret # Also used for HMAC signing
GITHUB_REDIRECT_URI=http://localhost:3001/auth/github/callback

# Vercel
VERCEL_ACCESS_TOKEN=your_vercel_token

# Workspace Storage
WORKSPACES_DIR=./workspaces # Local dev
# WORKSPACES_DIR=/projects   # Railway production (persistent volume)

# Logging
LOG_LEVEL=info # info, action, success, error, journey
```

### Frontend (.env)

```bash
# API
VITE_API_URL=http://localhost:3001

# Supabase Auth
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

---

## Performance Benchmarks

### Quick Pipeline (Text-Only)

| Operation | Time | Blocking? | Optimizable? |
|-----------|------|-----------|--------------|
| Ensure base project | 1-2s | Yes | ✅ Cache check |
| LLM generation | 25-30s | Yes | ❌ Model dependent |
| Format for Sandpack | 1s | Yes | ✅ Async file read |
| **TOTAL** | **~30-40s** | | |

**Token Usage**: ~5-10K tokens per generation
**Cost**: $0.02-0.05 per page

### Full Pipeline (Figma-Based)

| Operation | Time | Blocking? | Optimizable? |
|-----------|------|-----------|--------------|
| Figma ingestion | 0-10s (cached) | Yes | ✅ Usually cached |
| Flow mapping | 20-40s | Yes | ⚠️ Remove 60s hardcoded delay |
| Foundation (npm install) | 60-120s | **YES** | ✅✅ **Make async** |
| Fetch deep node (per frame) | 1-2s | Yes | ✅ Parallelize |
| Deduce hierarchy (per frame) | 10-20s | Yes | ❌ LLM dependent |
| Ensure primitives (per frame) | 10-15s | Yes | ✅ Parallelize |
| Build components (per component) | 10-20s | Yes | ✅ Parallelize |
| Build page (per page) | 15-25s | Yes | ❌ Needs components done |
| Update routing (per page) | 5-10s | Yes | ❌ Sequential file edits |
| **TOTAL (1 page, 3 components)** | **~300-400s** | | |

**Token Usage**: ~50-100K tokens per generation
**Cost**: $0.20-0.50 per page

### Optimization Impact Estimates

| Optimization | Current Time | Potential Time | Savings |
|--------------|-------------|----------------|---------|
| Make npm install async | 60-120s blocking | 0-5s wait | **-60-115s** |
| Parallelize frame fetching | 5-10s (5 frames sequential) | 1-2s (parallel) | **-3-8s** |
| Parallelize component building | 30-60s (3 components sequential) | 10-20s (parallel) | **-20-40s** |
| Remove 60s hardcoded delay | 60s always | 0-5s (adaptive backoff) | **-55-60s** |
| Optimize rate limiting | 10s (5 frames × 2s) | 2-4s (adaptive) | **-6-8s** |
| **TOTAL POTENTIAL SAVINGS** | | | **-144-231s** |
| **New estimated time** | 300-400s | **~150-170s** | **~50% faster** |

---

## Glossary

- **Agent**: LangGraph-based AI that can use tools (FileWrite, FileRead, etc.) to accomplish tasks
- **Pipeline**: Execution path for code generation (Quick or Full)
- **Orchestrator**: Multi-phase coordinator for Full pipeline (Figma-based)
- **Flow Mapper**: Analyzes Figma structure and creates execution plan
- **Build Registry**: Cache of created components to avoid recreating
- **Workspace**: Per-project directory containing generated code
- **Sandpack**: Code preview format { path: { code: string, hidden: bool } }
- **SSE**: Server-Sent Events, used for real-time streaming from backend
- **Session**: Conversation context for agent (projectId)
- **Journey**: Agent's internal reasoning trail (tool calls, decisions)
- **Skeleton**: Cached Figma design structure (depth=3)
- **Deep Node**: Full Figma frame data with all child layers
- **Primitive**: Basic UI component (Button, Card, Input) from shadcn
- **Frame**: Top-level Figma design element (usually = 1 page)

---

## Next Steps

Based on the comprehensive audit, the recommended priority order for fixes:

### Immediate (This Sprint)
1. ✅ Fix journey logging to persist to database
2. ✅ Fix abort cleanup to flush logs
3. ✅ Add projectId to GET endpoint logger
4. ✅ Add onError callbacks to all orchestrator agent.run() calls

### High Priority (Next Sprint)
1. 🔧 Remove 60s hardcoded delay in flow-mapper.ts
2. 🔧 Make rate limiting adaptive based on actual headers
3. 🔧 Convert file operations to async (fs.promises)
4. 🔧 Make npm install async/backgrounded
5. 🔧 Implement timeout protection on all LLM calls
6. 🔧 Encrypt Figma tokens in database

### Quality of Life
1. Add comprehensive input validation (Zod schemas)
2. Implement structured logging with consistent patterns
3. Add performance metrics tracking
4. Create decision matrix for pipeline selection
5. Parallelize frame fetching and component building
6. Add observability/tracing spans

---

**End of Context Document**

> This document is a living reference. Update it as the architecture evolves.
> Last updated: 2026-02-24
