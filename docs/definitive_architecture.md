# The Definitive Figma-to-Fullstack Architecture
## Version 1.0.0 | End-to-End System Blueprint

This document is the single source of truth for building a system that converts large-scale Figma design inputs (10–50 frames) into a production-ready fullstack web application.

---

## Part 1: System Overview

### 1.1 Core Philosophy
| Principle | Description |
| :--- | :--- |
| **Systems Engineering** | Treat 50 frames as a **Single System**, not 50 separate tasks. Build the Platform first (Schema + Components), then assemble pages. |
| **Inject, Don't Reinvent** | Use battle-tested open-source tools for the agentic loop. You build the Controller (orchestration); the Engine (execution) is off-the-shelf. |
| **Surgical Context** | Never feed the full Figma file to the LLM. Use an MCP server to provide only the specific node data needed for the current task. |

### 1.2 The Four System Components
| Component | Role | Implementation |
| :--- | :--- | :--- |
| **The Brain (Controller)** | Deterministic code that holds state, manages the plan, and assembles prompts. | ~150 lines of Node.js/Python. **You build this.** |
| **The Legs (Engine)** | Agentic loop that executes tasks, handles tool calls, and retries. | **LangGraph** (Recommended). See Section 2.2. |
| **The Eyes (Librarian)** | Fetches surgical slices of Figma data on-demand. | MCP Server. **You build this.** |
| **The Memory (Registry)** | Tracks what's built, file paths, and component interfaces. | JSON file or SQLite. **You build this.** |

---

## Part 2: Technology Stack

### 2.1 Final Stack Recommendation
```
┌─────────────────────────────────────────────────────────────┐
│                 ORCHESTRATION LAYER                         │
├─────────────────────────────────────────────────────────────┤
│  Controller: Node.js Script (TypeScript)                    │
│  Engine: LangGraph (Python) OR OpenHands (Sandboxed)        │
│  LLM: Claude 3.5 Sonnet (Recommended) OR GPT-4o             │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                    CONTEXT LAYER (MCP)                      │
├─────────────────────────────────────────────────────────────┤
│  Figma Parser: Filters raw JSON to ~5% of original size     │
│  Node Cache: /cache/nodes/{nodeId}.json                     │
│  Tools: get_file_structure, get_node_detail, get_styles     │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                       OUTPUT LAYER                          │
├─────────────────────────────────────────────────────────────┤
│  Frontend: React + Tailwind + shadcn/ui                     │
│  Backend: Node.js/Express + Drizzle ORM + Postgres          │
│  Shared Types: shared/schema.ts, shared/api-types.ts        │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Open-Source Engine Selection
Based on research, here is the final recommendation:

| Tool | Best For | My Verdict |
| :--- | :--- | :--- |
| **LangGraph** | Complex, stateful, multi-step workflows with branching and loops. | ✅ **Primary Choice.** Best for your use case. |
| **OpenHands** | Automating coding tasks in a secure sandbox. | ✅ **Alternative.** Great if you want a simpler "Agent-in-a-Box." |
| **PydanticAI** | Type-safe, structured LLM outputs. | ⚠️ **Bridge Layer.** Use for Controller-to-Engine communication. |

> [!IMPORTANT]
> **Final Recommendation:** Use **LangGraph** as the Engine. It gives you explicit control over the "Write -> Verify -> Fix -> Repeat" loop with built-in checkpointing.

---

## Part 3: The 7-Phase Workflow

This is the complete end-to-end flow. Each phase explicitly states whether it uses the Agentic Loop.

### Phase 0: Data Ingestion (Deterministic)
**Goal:** Turn 50MB of raw Figma JSON into indexed, queryable data.
**Agentic Loop:** ❌ No

| Step | Action |
| :--- | :--- |
| 0.1 | Fetch full Figma file JSON via REST API. |
| 0.2 | Filter: Strip vector paths, image fills, export settings, plugin data. |
| 0.3 | Index: Store `structure.json` (list of all frames) and individual `nodes/{id}.json`. |
| 0.4 | Extract: Parse `styles.json` (colors, typography, spacing). |

**Output Files:**
```
/cache/figma-{fileId}/
  structure.json    # List of all frame names and IDs (~10KB)
  styles.json       # Global design tokens (~5KB)
  nodes/
    {nodeId}.json   # Individual node data (fetched on-demand)
```

---

### Phase 1: The Architect (Agentic - Single Pass)
**Goal:** Generate the `master_plan.json`.
**Agentic Loop:** ✅ Yes (Single LLM call, not a loop)

**Input to LLM:**
- `structure.json` (list of 50 frame names)
- `styles.json` (global tokens)
- 10 sampled `nodes/{id}.json` (representative frames)

**LLM Output (`master_plan.json`):**
```typescript
interface MasterPlan {
  database_schema: {
    tables: Array<{
      name: string;
      columns: Array<{ name: string; type: string; nullable: boolean }>;
      relations: Array<{ to: string; type: 'one-to-many' | 'one-to-one' }>;
    }>;
  };
  api_routes: Array<{
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    path: string;
    description: string;
    linkedFrames: string[];
  }>;
  component_registry: Array<{
    name: string;
    figmaNodeId: string;
    usedInFrames: string[];
    dependencies: string[]; // Other components it uses
  }>;
  page_routes: Array<{
    path: string;
    frameName: string;
    figmaNodeId: string;
  }>;
  build_order: string[]; // Topologically sorted list
}
```

---

### Phase 2: The Approval Gate (Deterministic - Human)
**Goal:** Pause for human review and approval.
**Agentic Loop:** ❌ No

The system presents the `master_plan.json` for review:
- Database Schema → User approves or modifies.
- API Routes → User approves or adds endpoints.
- Component List → User approves or renames.

> [!CAUTION]
> **This step is non-negotiable.** Changing a database schema after 40 pages are built costs hours. Changing it here costs 10 seconds.

---

### Phase 3: Scaffolding (Hybrid)
**Goal:** Build the "Bucket of Bricks."

| Sub-Phase | Task | Agentic? |
| :--- | :--- | :---: |
| 3a | Install shadcn/ui primitives (Button, Input, Card). | ❌ No |
| 3b | Generate `tailwind.config.ts` from `master_plan.global_theme`. | ❌ No |
| 3c | Generate `shared/schema.ts` (Drizzle types) from `master_plan.database_schema`. | ❌ No |
| 3d | Generate `shared/api-types.ts` from `master_plan.api_routes`. | ❌ No |
| 3e | **Build Custom Domain Components** (UserCard, StatCard). | ✅ **Yes** |

**3e Detail:** For each component in `master_plan.component_registry`:
1. Conductor fetches `nodes/{componentId}.json` from MCP.
2. Conductor sends a prompt to the Engine: "Build `UserCard.tsx` using base Button and Avatar."
3. Engine writes code, runs `tsc`, fixes errors, repeats until success.
4. Conductor updates Registry: `{ UserCard: { built: true, path: '...' } }`.

---

### Phase 4: Backend Generation (Agentic)
**Goal:** Generate API route handlers and database migrations.
**Agentic Loop:** ✅ Yes

This is the **missing piece** from previous documents. Here is how it works:

**For each route in `master_plan.api_routes`:**
1. Conductor assembles a prompt with:
   - The route definition (method, path, description).
   - The relevant database schema slice.
   - The linked Figma frame context (what UI triggers this).
2. Engine generates:
   - `server/routes/{routeName}.ts` (Express handler).
   - `server/db/{tableName}.queries.ts` (Drizzle query helpers).
3. Validation: Run `tsc` and basic unit test stubs.

**Example Prompt:**
```
You are a backend engineer. Generate the API handler for:
Route: POST /api/projects
Description: Creates a new project for the authenticated user.
Database Schema: users (id, email), projects (id, name, owner_id -> users.id)
Rules: Use Drizzle ORM. Return 201 on success. Validate input with Zod.
```

---

### Phase 5: Page Assembly (Agentic)
**Goal:** Build all 50 pages by assembling pre-built components.
**Agentic Loop:** ✅ Yes

**For each page in `master_plan.page_routes` (following `build_order`):**
1. Conductor fetches the page's Figma node data.
2. Conductor assembles a prompt with:
   - The Figma layout spec.
   - The list of already-built components (from Registry).
   - The API types for data fetching.
3. Engine generates `client/src/pages/{PageName}.tsx`.
4. Validation: `tsc --noEmit`.

**The "Pre-composition Payoff":** Page #40 is fast because 90% of its components are already in the Registry. The Engine just imports them.

---

### Phase 6: Validation (Deterministic)
**Goal:** Final QA checks.
**Agentic Loop:** ❌ No

| Check | Command |
| :--- | :--- |
| TypeScript | `npx tsc --noEmit` |
| Linting | `npx eslint .` |
| Build | `npm run build` |
| (Optional) Visual Diff | Screenshot vs. Figma export. |

---

### Phase 7: Final Output
The system produces a complete, deployable codebase:
```
/project
  /client              # React app
    /src
      /components/ui   # shadcn primitives
      /components      # Custom domain components
      /pages           # All 50 pages
  /server              # Express backend
    /routes            # API handlers
    /db                # Drizzle schema & queries
  /shared              # Shared types
    schema.ts
    api-types.ts
  tailwind.config.ts
  drizzle.config.ts
```

---

## Part 4: The Controller Logic (Pseudocode)

```typescript
// controller.ts (~150 lines)
async function run(masterPlan: MasterPlan) {
  const registry = loadRegistry(); // { components: {}, pages: {}, routes: {} }
  const engine = new LangGraphEngine();

  // Phase 3e: Build Custom Components
  for (const comp of masterPlan.component_registry) {
    if (registry.components[comp.name]?.built) continue;
    const figmaData = await mcp.getNodeDetail(comp.figmaNodeId);
    const prompt = buildComponentPrompt(comp, figmaData, registry);
    const result = await engine.run(prompt);
    registry.components[comp.name] = { built: true, path: result.filePath };
    saveCheckpoint(registry);
  }

  // Phase 4: Build Backend Routes
  for (const route of masterPlan.api_routes) {
    if (registry.routes[route.path]?.built) continue;
    const prompt = buildRoutePrompt(route, masterPlan.database_schema);
    const result = await engine.run(prompt);
    registry.routes[route.path] = { built: true, path: result.filePath };
    saveCheckpoint(registry);
  }

  // Phase 5: Build Pages
  for (const page of masterPlan.page_routes) {
    if (registry.pages[page.path]?.built) continue;
    const figmaData = await mcp.getNodeDetail(page.figmaNodeId);
    const prompt = buildPagePrompt(page, figmaData, registry);
    const result = await engine.run(prompt);
    registry.pages[page.path] = { built: true, path: result.filePath };
    saveCheckpoint(registry);
  }
}
```

---

## Part 5: Error Handling & Checkpointing

### 5.1 Retry Strategy
```
┌─────────────┐
│  EXECUTING  │
└──────┬──────┘
       │
       ▼ (failure)
┌─────────────┐     attempt < 3     ┌─────────────┐
│   FAILED    │ ──────────────────► │   RETRY     │
└──────┬──────┘                     └──────┬──────┘
       │                                   │
       │ attempt >= 3                      │ (success)
       ▼                                   ▼
┌─────────────┐                     ┌─────────────┐
│  ESCALATE   │                     │  CONTINUE   │
│  (to human) │                     └─────────────┘
└─────────────┘
```

### 5.2 Checkpoint Schema
```json
// .figma-build/checkpoint.json
{
  "version": 1,
  "lastUpdated": "2024-12-27T04:00:00Z",
  "registry": {
    "components": { "UserCard": { "built": true, "path": "..." } },
    "routes": { "/api/users": { "built": true, "path": "..." } },
    "pages": { "/dashboard": { "built": true, "path": "..." } }
  },
  "failedTasks": []
}
```

---

## Part 6: Cost & Token Optimization

| Strategy | Impact |
| :--- | :--- |
| **Surgical Context Fetch** | Reduces input tokens by ~95% per task. |
| **Fresh Session Per Task** | Avoids accumulating message history. |
| **Registry Summary** | Pass component *signatures*, not full code, as context. |
| **Use Cheaper Model for Validation** | Use GPT-4o-mini for `tsc` error reflection. |

---

## Summary: The Flow Diagram

```mermaid
graph TD
    A[50 Figma Frames] --> B[Phase 0: MCP Librarian - Filter & Cache]
    B --> C[Phase 1: Architect LLM - Generate Master Plan]
    C --> D[Phase 2: APPROVAL GATE - Human Review]
    D -- Approved --> E[Phase 3a-d: Deterministic Scaffolding]
    E --> F[Phase 3e: Agentic Loop - Build Components]
    F --> G[Phase 4: Agentic Loop - Build Backend]
    G --> H[Phase 5: Agentic Loop - Build Pages]
    H --> I[Phase 6: Deterministic Validation]
    I --> J[Phase 7: Deployable Fullstack App]
```

---

> [!IMPORTANT]
> This architecture ensures that the "Agentic Part" (the LLM loop) happens only at the **Atomic Level** (a single component or route), while the **Global Strategy** (the order of operations, the plan, the registry) remains deterministic and 100% predictable.
