# Figma-to-Fullstack Agentic Architecture

Based on everything we've discussed, here is the comprehensive, end-to-end architecture. I've incorporated all refinements, addressed the gaps, and structured it as an implementable blueprint.

---

## 1. System Philosophy

**"Inject, Don't Reinvent"**

| Component | What It Is | Who Builds It |
| --- | --- | --- |
| **The Brain (Controller)** | Deterministic code (~100-200 lines) that holds state, manages the plan, and assembles prompts | You (custom) |
| **The Legs (Engine)** | Battle-tested agentic loop that executes tasks, handles tool calls, retries | Open source (LangGraph/OpenAI Assistants) |
| **The Eyes (MCP Librarian)** | Custom server that fetches surgical slices of Figma data on-demand | You (custom) |
| **The Memory (Registry)** | External JSON/DB that tracks what's built, file paths, and component interfaces | You (custom) |

---

## 2. Tech Stack

```
┌─────────────────────────────────────────────────────────┐
│                    ORCHESTRATION LAYER                  │
├─────────────────────────────────────────────────────────┤
│  Controller: Node.js/Python Script (State Machine)     │
│  Engine: LangGraph OR OpenAI Assistants API            │
│  Model: Claude 3.5 Sonnet / GPT-4o (single model)      │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│                    CONTEXT LAYER (MCP)                  │
├─────────────────────────────────────────────────────────┤
│  Figma Parser: Filters raw JSON → structural metadata  │
│  Node Fetcher: Returns specific node data on-demand    │
│  Cache: Stores parsed/filtered Figma data              │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│                    OUTPUT LAYER                         │
├─────────────────────────────────────────────────────────┤
│  Frontend: React + Tailwind + shadcn/ui                │
│  Backend: Node.js/Express + Postgres + Drizzle ORM     │
│  Types: shared/schema.ts + shared/routes.ts            │
└─────────────────────────────────────────────────────────┘

```

---

## 3. The Complete Workflow

### Phase 0: Ingestion & Filtering (MCP Librarian)

**Goal:** Turn 50MB of raw Figma JSON into indexed, queryable data.

```tsx
// MCP Server Schema - What we KEEP vs DISCARD

interface FilteredFigmaNode {
  id: string;
  name: string;
  type: "FRAME" | "COMPONENT" | "INSTANCE" | "TEXT" | "GROUP";

  // KEEP: Structure
  children: FilteredFigmaNode[];

  // KEEP: Layout properties
  layout: {
    mode: "HORIZONTAL" | "VERTICAL" | "NONE";
    padding: { top: number; right: number; bottom: number; left: number };
    gap: number;
    alignment: string;
  };

  // KEEP: Style tokens (referenced, not raw values)
  styles: {
    fill?: string;      // "primary" or "#6d28d9"
    stroke?: string;
    typography?: string; // "heading-lg" or { family, size, weight }
    borderRadius?: number;
    shadow?: string;
  };

  // KEEP: Text content
  characters?: string;

  // KEEP: Component metadata
  componentId?: string;  // If this is an instance
  variantProperties?: Record; // { "State": "hover", "Size": "lg" }

  // DISCARD: Vector paths, image fills, export settings, plugin data
}

```

**MCP Tools Exposed:**

| Tool | Input | Output |
| --- | --- | --- |
| `get_file_structure` | fileId | List of all frames with IDs and names |
| `get_global_styles` | fileId | Extracted color/typography/spacing tokens |
| `get_node_detail` | nodeId | Full FilteredFigmaNode for ONE component/frame |
| `get_component_instances` | componentId | List of frames where this component appears |

**Caching Strategy:**

```
/cache
  /figma-{fileId}
    /structure.json      # Frame list (tiny)
    /styles.json         # Global tokens (tiny)
    /nodes
      /{nodeId}.json     # Individual node data (fetched on-demand)

```

---

### Phase 1: The Architect (Global Analysis)

**Goal:** Produce a "Master Plan" that the human approves before any code is written.

**Input:** Filtered Figma structure + sampled frames (10 diverse frames for pattern detection)

**The Architect Agent Prompt:**

```
You are a Senior Software Architect. Analyze this Figma structure and produce a Master Plan.

INPUT:
- File structure: [list of 40 frame names]
- Sample frame data: [10 representative frames with full detail]
- Global styles: [extracted tokens]

OUTPUT (JSON):
1. database_schema: Tables, columns, relations
2. api_routes: RESTful endpoints derived from UI actions
3. global_theme: Tailwind config tokens
4. component_registry: Reusable components detected with usage map
5. page_routes: URL structure
6. build_order: Suggested sequence (Auth → Core → Settings)
7. integrations_needed: (Stripe, Auth provider, etc.)

```

**Master Plan Output Schema:**

```tsx
interface MasterPlan {
  database_schema: {
    tables: Array<{
      name: string;
      columns: Array<{ name: string; type: string; nullable: boolean }>;
      relations: Array<{ to: string; type: "one-to-one" | "one-to-many" }>;
    }>;
  };

  api_routes: Array<{
    method: "GET" | "POST" | "PUT" | "DELETE";
    path: string;
    description: string;
    linkedFrames: string[]; // Which Figma frames use this
  }>;

  global_theme: {
    colors: Record;
    typography: Record;
    spacing: Record;
    borderRadius: Record;
  };

  component_registry: Array<{
    name: string;           // "UserCard"
    figmaNodeId: string;    // Source of truth
    usedInFrames: string[]; // ["Dashboard", "TeamPage", "Settings"]
    variants: string[];     // ["default", "compact", "highlighted"]
    props: Array<{ name: string; type: string }>; // Inferred props
    dependencies: string[]; // ["Button", "Avatar"] - OTHER components it uses
  }>;

  page_routes: Array<{
    path: string;
    frameName: string;
    figmaNodeId: string;
    components: string[]; // Components used on this page
    requiresAuth: boolean;
  }>;

  build_order: Array<{
    phase: number;
    name: string;        // "Authentication Flow"
    items: string[];     // ["LoginPage", "SignupPage", "ForgotPassword"]
    reason: string;      // "Foundation - defines User model"
  }>;
}

```

---

### Phase 1.5: The Approval Gate (CRITICAL)

**System Action:** Execution PAUSES. No code is written.

**User Receives:**

```markdown
## 📋 Build Plan - Awaiting Your Approval

### Database Schema
| Table | Columns | Relations |
|-------|---------|-----------|
| users | id, email, name, avatar_url, created_at | - |
| projects | id, name, owner_id, status | belongs_to: users |
| tasks | id, title, project_id, assignee_id, status | belongs_to: projects, users |

### Detected Components (12 total)
- **UserCard** - Used in 5 frames (Dashboard, Team, Settings...)
- **TaskRow** - Used in 3 frames
- **StatCard** - Used in 4 frames
...

### Proposed Build Order
1. Auth Flow (Login, Signup) - Establishes User model
2. Dashboard - Heavy component creation
3. Project Detail - Reuses Dashboard components
4. Settings - Final assembly

### Questions for You:
1. Should `projects` have a `team_id` for multi-tenant support?
2. I see a "Premium" badge - should I add a `subscription_tier` to users?

**[Approve] [Modify Schema] [Add Fields]**

```

**Why This Matters:** Changing a database column AFTER 40 pages are built = hours of refactoring. Changing it HERE = 10 seconds.

---

### Phase 2: The Foundation (Scaffolding)

**Goal:** Build the "Bucket of Bricks" so the Builder never recreates primitives.

**Executed by Controller (deterministic, no LLM):**

```bash
# 1. Install shadcn/ui primitives
npx shadcn-ui@latest add button input card avatar badge dialog tabs

# 2. Generate tailwind.config.ts from Master Plan
# 3. Generate src/index.css with CSS variables
# 4. Generate shared/schema.ts (database types)
# 5. Generate shared/routes.ts (API contract types)

```

**Output Files:**

```
src/
  components/
    ui/           # shadcn primitives (Button, Input, etc.)
  lib/
    utils.ts
shared/
  schema.ts       # Database types (from approved schema)
  routes.ts       # API types (from approved routes)
tailwind.config.ts
src/index.css

```

---

### Phase 3: The Builder (Iterative Execution Loop)

**Goal:** Build components and pages one-by-one, with surgical context injection.

### The Controller (Your Custom Code)

```tsx
// controller.ts - The State Machine (~150 lines)

interface ControllerState {
  masterPlan: MasterPlan;
  currentPhase: number;
  currentTask: {
    type: "component" | "page";
    name: string;
    figmaNodeId: string;
    attempt: number;
  } | null;

  // THE MEMORY - What has been built
  registry: {
    components: Map;
      built: boolean;
    }>;
    pages: Map;
  };

  // Error tracking
  failedAttempts: Array<{
    task: string;
    error: string;
    timestamp: Date;
  }>;
}

async function runController(state: ControllerState) {
  while (hasRemainingTasks(state)) {
    // 1. Determine next task (respecting dependency order)
    const nextTask = getNextTask(state);

    // 2. Resolve dependencies - ensure all required components are built
    const unbuiltDeps = getUnbuiltDependencies(nextTask, state);
    if (unbuiltDeps.length > 0) {
      // Build dependencies first (recursive)
      for (const dep of unbuiltDeps) {
        await buildComponent(dep, state);
      }
    }

    // 3. Fetch ONLY the relevant Figma data
    const figmaContext = await mcp.getNodeDetail(nextTask.figmaNodeId);

    // 4. Assemble the focused prompt
    const prompt = assemblePrompt(nextTask, figmaContext, state);

    // 5. Execute via the Engine (LangGraph/OpenAI)
    const result = await engine.execute(prompt);

    // 6. Handle result
    if (result.success) {
      updateRegistry(state, nextTask, result.files);
      persistCheckpoint(state);
    } else {
      handleFailure(state, nextTask, result.error);
    }
  }
}

```

### The Prompt Factory (Context Assembly)

```tsx
function assemblePrompt(
  task: Task,
  figmaData: FilteredFigmaNode,
  state: ControllerState
): string {

  // GLOBAL CONTEXT (always included, low tokens)
  const globalContext = `
## Global Context
- Design System: Tailwind + shadcn/ui
- Database Schema: ${summarizeSchema(state.masterPlan.database_schema)}
- Available UI Primitives: Button, Input, Card, Avatar, Badge, Dialog
`;

  // LOCAL CONTEXT (specific to this task)
  const builtComponents = getBuiltComponentsSummary(state.registry);
  // Example: "UserCard (src/components/UserCard.tsx) - props: { user: User, compact?: boolean }"

  const localContext = `
## Your Current Task
Build: ${task.type === 'component' ? 'Component' : 'Page'} "${task.name}"
Output File: ${getTargetPath(task)}

## Already Built Components (REUSE THESE)
${builtComponents}

## Figma Design Spec for "${task.name}"
${JSON.stringify(figmaData, null, 2)}

## Rules
1. Import types from '@/shared/schema'
2. Import UI primitives from '@/components/ui'
3. Import built components from their paths listed above
4. Match the Figma layout exactly
5. Use Tailwind classes that reference our theme tokens
`;

  return globalContext + localContext;
}

```

### Dependency Resolution (Topological Sort)

```tsx
function getBuildOrder(components: ComponentRegistry[]): string[] {
  // Build dependency graph
  const graph = new Map();
  const inDegree = new Map();

  for (const comp of components) {
    graph.set(comp.name, comp.dependencies);
    inDegree.set(comp.name, 0);
  }

  // Calculate in-degrees
  for (const [_, deps] of graph) {
    for (const dep of deps) {
      inDegree.set(dep, (inDegree.get(dep) || 0) + 1);
    }
  }

  // Kahn's algorithm for topological sort
  const queue: string[] = [];
  for (const [node, degree] of inDegree) {
    if (degree === 0) queue.push(node);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);

    for (const neighbor of graph.get(current) || []) {
      const newDegree = inDegree.get(neighbor)! - 1;
      inDegree.set(neighbor, newDegree);
      if (newDegree === 0) queue.push(neighbor);
    }
  }

  // Detect circular dependencies
  if (order.length !== components.length) {
    throw new Error("Circular dependency detected!");
  }

  return order;
}

```

---

### Phase 4: Error Recovery & Checkpointing

**Checkpoint Schema (persisted to disk/DB after each successful task):**

```tsx
interface Checkpoint {
  version: number;
  timestamp: Date;
  state: ControllerState;

  // Recovery info
  lastSuccessfulTask: string;
  pendingTasks: string[];
}

// Saved to: .figma-build/checkpoint.json

```

**Error Recovery State Machine:**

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

**Retry Strategy:**

```tsx
async function handleFailure(state: ControllerState, task: Task, error: string) {
  state.currentTask.attempt++;

  if (state.currentTask.attempt < 3) {
    // Retry with enhanced prompt
    const enhancedPrompt = `
Previous attempt failed with error: ${error}

Please fix the issue and try again. Common fixes:
- Check import paths
- Ensure all props are typed
- Verify component exists before importing
`;
    await engine.execute(enhancedPrompt);
  } else {
    // Escalate to human
    state.failedAttempts.push({ task: task.name, error, timestamp: new Date() });
    console.log(`⚠️ Task "${task.name}" failed 3 times. Skipping and continuing.`);

    // Option: Pause for human intervention
    // await promptUser(`Task failed. [Skip] [Retry Manually] [Abort]`);
  }
}

```

---

### Phase 5: Variant & State Handling

**Figma Variants → Code Variants:**

```tsx
// From Figma: Button with variants { Size: "sm" | "md" | "lg", State: "default" | "hover" | "disabled" }

// Generated Code:
interface ButtonProps {
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  children: React.ReactNode;
}

const Button = ({ size = "md", disabled, children }: ButtonProps) => {
  return (

      {children}

  );
};

```

**State Mapping:**

| Figma State | CSS/React Handling |
| --- | --- |
| `hover` | Tailwind `hover:` prefix |
| `focus` | Tailwind `focus:` prefix |
| `disabled` | `disabled` prop + `disabled:` prefix |
| `active` | Tailwind `active:` prefix |
| `loading` | Boolean prop + conditional rendering |

---

### Phase 6: Validation Pipeline

**After each component/page is built:**

```tsx
async function validateBuild(filePath: string): Promise {
  const results: ValidationResult = { passed: true, errors: [] };

  // 1. TypeScript Check
  const tscResult = await exec(`npx tsc --noEmit ${filePath}`);
  if (tscResult.exitCode !== 0) {
    results.passed = false;
    results.errors.push({ type: "typescript", message: tscResult.stderr });
  }

  // 2. ESLint Check
  const eslintResult = await exec(`npx eslint ${filePath}`);
  if (eslintResult.exitCode !== 0) {
    results.passed = false;
    results.errors.push({ type: "eslint", message: eslintResult.stderr });
  }

  // 3. Build Check (does it compile?)
  const buildResult = await exec(`npx vite build --mode development`);
  if (buildResult.exitCode !== 0) {
    results.passed = false;
    results.errors.push({ type: "build", message: buildResult.stderr });
  }

  // 4. (Optional) Visual Regression - compare screenshot to Figma export
  // This is expensive but catches visual drift

  return results;
}

```

---

## 4. Complete Data Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                              USER INPUT                                  │
│                         (40 Figma Frames)                                │
└─────────────────────────────────┬────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                        MCP LIBRARIAN (Phase 0)                           │
│  • Filter raw JSON (discard vectors, images)                             │
│  • Index all nodes by ID                                                 │
│  • Extract global styles                                                 │
│  • Cache structured data                                                 │
└─────────────────────────────────┬────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                      ARCHITECT AGENT (Phase 1)                           │
│  • Scan structure for patterns                                           │
│  • Detect reusable components                                            │
│  • Infer database schema from UI fields                                  │
│  • Generate Master Plan JSON                                             │
└─────────────────────────────────┬────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                      APPROVAL GATE (Phase 1.5)                           │
│  ⏸️  PAUSE - Human reviews & approves:                                   │
│     • Database schema                                                    │
│     • API routes                                                         │
│     • Component list                                                     │
│     • Build order                                                        │
└─────────────────────────────────┬────────────────────────────────────────┘
                                  │ ✅ Approved
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                      SCAFFOLDING (Phase 2)                               │
│  • Install shadcn/ui primitives                                          │
│  • Generate tailwind.config.ts                                           │
│  • Generate shared/schema.ts                                             │
│  • Generate shared/routes.ts                                             │
└─────────────────────────────────┬────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    BUILDER LOOP (Phase 3)                                │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  CONTROLLER (Deterministic Code)                                    │ │
│  │  • Reads Master Plan                                                │ │
│  │  • Resolves dependencies (topological sort)                         │ │
│  │  • Fetches relevant Figma node via MCP                              │ │
│  │  • Assembles focused prompt                                         │ │
│  │  • Updates registry after success                                   │ │
│  │  • Persists checkpoint                                              │ │
│  └──────────────────────────────┬──────────────────────────────────────┘ │
│                                 │                                        │
│                                 ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  ENGINE (LangGraph / OpenAI Assistants)                             │ │
│  │  • Receives focused prompt                                          │ │
│  │  • Calls tools (write_file, read_file, run_command)                 │ │
│  │  • Handles retries & error correction                               │ │
│  │  • Returns success/failure                                          │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                 │                                        │
│                                 ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  VALIDATION                                                         │ │
│  │  • TypeScript check                                                 │ │
│  │  • ESLint check                                                     │ │
│  │  • Build check                                                      │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                 │                                        │
│                    ◄────────────┴────────── (loop until all tasks done)  │
└──────────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                         FINAL OUTPUT                                     │
│  • Complete React application                                            │
│  • All 40 pages built                                                    │
│  • Shared component library                                              │
│  • Type-safe API layer                                                   │
│  • Database schema ready for deployment                                  │
└──────────────────────────────────────────────────────────────────────────┘

```

---

## 5. Key Trade-offs & Decisions

| Decision | Trade-off | Rationale |
| --- | --- | --- |
| **Single model (Claude/GPT-4o)** | Higher per-task cost vs. cheaper models | Consistency in style + logic; no "translation" between models |
| **Deterministic Controller** | More upfront code vs. "let LLM decide" | Predictable execution; checkpointing; no context drift |
| **Approval Gate before code** | Slower start vs. immediate building | Prevents cascade failures from wrong schema |
| **On-demand Figma fetch** | Slight latency vs. preloading all | Keeps context window clean; scales to 100+ frames |
| **Topological dependency sort** | Complexity vs. naive ordering | Ensures components are built before pages that use them |

---

## 6. What's NOT Covered (Future Enhancements)

1. **Visual Regression Testing** - Screenshot comparison to Figma exports
2. **Responsive Breakpoints** - Detecting mobile/tablet variants in Figma
3. **Animation/Interaction Specs** - Figma prototyping data → Framer Motion
4. **Asset Pipeline** - Automated image optimization, icon sprite generation
5. **Parallel Builds** - Building independent components concurrently
6. **Real-time Collaboration** - Multiple users editing the plan

---

## Summary

This architecture gives you:

- ✅ **Efficiency**: Never feed 40 frames to the LLM. Feed 1 frame + the Plan.
- ✅ **Reliability**: Checkpoints after every task. Resume from failure.
- ✅ **Control**: Human approves schema before code. No runaway builds.
- ✅ **Reusability**: Components built once, imported everywhere.
- ✅ **Maintainability**: You own the Controller; the Engine is off-the-shelf.

