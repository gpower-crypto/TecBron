# Master Architecture: Figma-to-Fullstack System

This document defines the end-to-end engineering system for processing large-scale design inputs (10–50 Figma frames) into a production-ready web application.

---

## 1. Core Philosophy: "Systems Engineering, Not Task Coding"

We treat 40 frames as a **Single System**, not 40 separate tasks. The goal is to build the **Platform** (Schema + Components + Layouts) first, then assemble the pages.

| Principle | Description |
| :--- | :--- |
| **Map-Reduce Context** | Avoid token overflow by scanning all frames for metadata (Map) but building only one frame at a time (Reduce). |
| **Bucket of Bricks** | Pre-calculate atoms/primitives (Button, Input) based on global audit before building any page. |
| **The Handshake** | A mandatory human approval gate on the Database Schema and API Routes before code is written. |
| **Deterministic Conductor** | A rigid script manages the plan; a flexible Agentic Engine (LangGraph/OpenHands) executes the code. |

---

## 2. The 5-Phase Workflow

### Phase 0: The Librarian (Data Ingestion & Filtering)
*Using MCP (Model Context Protocol)*
- **Filter:** Strip vector paths, heavy images, and plugin data from the 50MB Figma JSON.
- **Index:** Store the global structure and individual node data in a surgical cache (`/cache/nodes/{id}.json`).
- **Tools:** `get_file_structure`, `get_node_detail`.

### Phase 1: The Architect (The Audit)
*Goal: Generate the Master Plan*
1. **Token Extraction:** Identify colors, typography, and spacing grid.
2. **Component Discovery:** Detect repeating patterns across screens ("UserStatCard" appears on 12 frames).
3. **Data Modeling:** Reverse-engineer the UI into a Drizzle/Prisma schema.
4. **Output:** A `master_plan.json` containing the Build Order, DB Schema, and Component Map.

### Phase 2: The Approval Gate (CRITICAL)
*Pause for Human Review*
- The system presents the **Master Plan**.
- **User Action:** "Yes, the schema looks right" or "Add a `tenant_id` to the Projects table."
- **Why:** Re-writing a schema after 40 pages are built is a project-killing mistake. We fix it here in 10 seconds.

### Phase 3: The Foundation (Agentic Scaffolding)
*The "Robust Foundation" Phase*
- **Base UI:** Agent installs and configures atomic components (Button, Input, Card) using `shadcn/ui`.
- **Project Shell:** Agent generates `tailwind.config.ts`, `index.css`, and shared layouts, resolving any environment conflicts.
- **Logical Types:** Agent generates `shared/schema.ts` and `shared/routes.ts`, ensuring type safety across the stack.

### Phase 4: The Builder (Iterative Vertical Slices)
*The Agentic Loop in Action*
- **Flow-Based Build:** Follow user flows (Auth -> Dashboard -> Settings).
- **The Loop:** For each frame in the build order:
    1. **Conductor** fetches the specific `nodeId` from the Librarian.
    2. **Conductor** assembles a prompt: "Build Page X using existing components Y and Z."
    3. **Engine (Agentic Loop)** Writes code -> Runs `tsc` -> Fixes errors -> Moves to `src/`.
- **Pre-composition Payoff:** Frame 40 takes 1/10th the tokens because 90% of its components are already in the "Bucket of Bricks."

### Phase 5: The Validator (QA)
- Check all routes against the Master Plan.
- Final build compilation and visual drift check (optional).

---

## 3. Technical Implementation: Conductor vs. Engine

```mermaid
graph TD
    A[User Input: 40 Figma Frames] --> B[MCP Librarian: Filtering & Caching]
    B --> C[Phase 1: Architect Agent]
    C --> D[master_plan.json]
    D --> E{APPROVAL GATE}
    E -- Approved --> F[Phase 3: Scaffolding Shell & Atoms]
    F --> G[Phase 4: Iterative Builder Loop]
    
    subgraph "The Loop (for each component/page)"
        G --> H[Conductor: Reads Plan & Fetches Node Data]
        H --> I[Engine: Agentic Loop - Write/Reflect/Fix]
        I --> J[Registry Update & Checkpoint]
        J --> G
    end
    
    style F fill:#fde68a
```

---

## 4. Why This Scales
1.  **Context Window Safety:** We never feed 40 frames to the LLM. We feed **1 Master Plan + 1 Surgical Node**.
2.  **Maintainability:** Changing a global primary color in `tailwind.config.ts` updates every page correctly because the Builder was forced to use the theme tokens.
3.  **Efficiency:** Re-using components isn't optional; it's the core of the build order.

---

## 5. Agentic Loop vs. Deterministic Code: The Full Breakdown

This is the key point of confusion: **Not every phase uses an LLM.** Here is the explicit breakdown:

| Phase | Task | Agentic Loop? | Explanation |
| :--- | :--- | :---: | :--- |
| **Phase 0** | Filter Figma JSON | ❌ No | Pure code. Your MCP server runs a deterministic filter. |
| **Phase 1** | Generate Master Plan | ✅ Yes | LLM analyzes 10 sampled frames to detect patterns. |
| **Phase 2** | Human Approval | ❌ No | Just a pause. No code. |
| **Phase 3a** | Install Atomic Primitives (Button, Input) | ✅ **YES** | Agent manages `shadcn-ui` init and component installs. |
| **Phase 3b** | Generate `tailwind.config.ts` | ✅ **YES** | Agent writes and verifies config against design tokens. |
| **Phase 3c** | Generate `shared/schema.ts` | ✅ **YES** | Agent builds schema and resolves type dependencies. |
| **Phase 3d** | Build Custom Domain Components | ✅ **YES** | LLM builds `UserCard.tsx`, `StatCard.tsx` from Figma specs. |
| **Phase 4** | Build Pages (Login, Dashboard, etc.) | ✅ **YES** | LLM assembles pages using the built components. |
| **Phase 5** | Validate Build | ❌ No | `tsc --noEmit` and `npm run build` are deterministic. |

---

### Zooming into Phase 3: The "Bucket of Bricks"
 
Phase 3 is **agentic-first**. While commands are known, the Agent executes them to ensure recovery from environment error.
 
#### 3a-3c: Agentic Scaffolding (Robustness Loop)
The Conductor triggers the Engine for these core setup tasks to handle interactive prompts and ensure build validity.

```bash
# 3a: Install base UI primitives from shadcn/ui
npx shadcn-ui@latest add button input card avatar badge dialog

# 3b: Generate tailwind.config.ts
node scripts/generate-tailwind-config.js --input master_plan.json

# 3c: Generate shared/schema.ts from the approved DB schema
node scripts/generate-drizzle-schema.js --input master_plan.json
```

#### 3d: Agentic Component Building (LLM Required)
This is where the **Agentic Loop** is triggered for the first time. The Master Plan identified custom components like `UserCard` and `StatCard`. These are **not** in any library; they must be generated from the Figma specs.

**How it works:**
1. The **Conductor** reads `master_plan.component_registry`. It sees `[UserCard, StatCard, ActivityList]`.
2. For each custom component, the **Conductor** does:
    - Fetch the Figma node data for that component (`mcp.getNodeDetail(component.figmaNodeId)`).
    - Assemble a prompt: *"Build `UserCard.tsx` using our base Button and Avatar. Here is the design spec."*
    - Invoke the **Agentic Engine** (LangGraph/OpenHands).
3. The **Agentic Engine** runs its internal loop:
    - Write code -> Run `tsc` -> If error, reflect and fix -> Repeat until success.
4. The **Conductor** updates the registry: `{ UserCard: { built: true, path: '...' } }`.

```mermaid
graph LR
    subgraph "Phase 3: Scaffolding"
        A[3a: Install Primitives] --> B[3b: Gen Tailwind Config]
        B --> C[3c: Gen Schema Types]
        C --> D{Custom Components?}
        D -- Yes --> E[3d: Agentic Loop per Component]
        D -- No --> F[Proceed to Phase 4]
        E --> F
    end
    
    style A fill:#fde68a
    style B fill:#fde68a
    style C fill:#fde68a
    style E fill:#fde68a
```
*(Yellow = Agentic)*

---

> [!IMPORTANT]
> Since this architecture relies on a complex stack (Next.js/Tailwind), the "Foundation" is handled agentically to guarantee project integrity even if the design input is messy.
