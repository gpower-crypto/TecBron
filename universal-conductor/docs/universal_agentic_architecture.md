# The Universal Agentic Architecture (UAA)
## Unified Blueprint for Figma-to-Fullstack Systems

This document represents the absolute final, optimized architecture. It is designed to be **direct, symmetrical, and scale-invariant**—equally robust for a 1-page landing page or a 50-frame enterprise SaaS.

---

## 1. The Core Split: Brain vs. Legs

In computer science, we separate **State Management** from **Execution**.

| Component | Logic Type | Role | Implementation |
| :--- | :--- | :--- | :--- |
| **The Brain (Conductor)** | **Deterministic** | Project Manager. Holds the plan, tracks registry, and decides "What's next?" | ~150 lines of JS/Python. |
| **The Legs (Engine)** | **Configured** | The "Worker." A pre-built LangGraph ReAct Agent. You just pass it tools; you don't write the loop. | **LangGraph** (Pre-built). |
| **The Eyes (Librarian)** | **Deterministic** | Context Filter. Fetches surgical Figma JSON slices via REST/MCP. | Custom MCP Server. |
| **The Handshake** | **Human** | Approval Gate. Validates the "Blueprint" before construction starts. | CLI / Web UI. |

---

## 2. The Tech Stack (Symmetrical)

| Layer | Frontend Choice | Backend Choice | Shared/Infrastructure |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js / React | Node.js / Express | **TypeScript** (System-wide) |
| **Styling/Schema** | Tailwind + shadcn/ui | Drizzle ORM | **shared/schema.ts** |
| **Logic** | React Query / Hooks | RESTful API Routes | **shared/routes.ts** |

---

## 3. The 8-Phase Execution Pipeline

### Phase 1: Ingestion (Librarian)
- **Action:** Fetch & Cache.
- **Goal:** Convert 50MB of raw Figma JSON into indexed nodes (`/cache/nodes/{id}.json`).
- **Simulated Result:** A searchable map of the app's structure without the token-heavy vector data.

### Phase 2: Analysis (Architect)
- **Action:** Agentic Audit.
- **Goal:** One-pass scan of the "Map" (Phase 1) to create `master_plan.json`.
- **Backend Symmetry:** Identify not just UI frames, but **data entities** (Users, Projects, Payments).

### Phase 3: Validation (Human Handshake)
- **Action:** Approval.
- **Goal:** Review the DB schema and API routes.
- **Simulation:** User adds a `slug` field to the `Project` table. The plan updates instantly.

### Phase 4: Scaffolding (Agentic Foundation)
- **Action:** Agentic Setup.
- **Goal:** Agent handles environment init, installs primitives (`shadcn/ui`), generates `tailwind.config`, and writes `shared/schema.ts`.
- **Simulation:** Agent runs `npx shadcn-ui add button`, notices a version conflict in `package.json`, and fixes it before proceeding.

### Phase 5: Primitives (Agentic - Atoms)
- **Action:** Build Custom Components.
- **Goal:** Create `UserCard.tsx`, `Sidebar.tsx`, etc., following the design tokens.
- **Loop:** `Fetch Node -> Write Code -> TSC check -> Fix -> Registry`.

### Phase 6: Core Logic (Agentic - Backend)
- **Action:** Build API Handlers.
- **Goal:** Create Express routes + Drizzle queries for every approved endpoint.
- **Simulation:** For `POST /projects`, the agent writes the Zod validation, the Drizzle insert, and error handling.

### Phase 7: Assembly (Agentic - Pages)
- **Action:** Composition.
- **Goal:** Build pages by "snapping" Primitives (Phase 5) onto Logic (Phase 6).
- **Benefit:** Page #40 is built in seconds because 90% of its needs are already in the Registry.

### Phase 8: Hardening (Deterministic)
- **Action:** QA.
- **Goal:** Final build test, linting, and type-check.

---

## 4. Simulation: The "Building a Dashboard" Trace

Let's simulate the Conductor's state during **Phase 7** for frame `Dashboard_v2`:

1.  **Brain:** "Next task: `DashboardPage`. Dependencies: `Sidebar`, `StatCard`, `get_stats_route`."
2.  **Librarian:** "Here is the filtered JSON for `nodeId: 456` (Dashboard)."
3.  **Brain:** Assembles prompt: *"Build DashboardPage. Use `Sidebar` (built), `StatCard` (built). Fetch data from `GET /api/stats` (built)."*
4.  **Legs (Engine):** 
    - *Attempt 1:* Writes code. Runs `tsc`. Fails: `SidebarProps` missing `user`.
    - *Reflect:* "I need to pass the user object from the auth context."
    - *Attempt 2:* Corrects code. Runs `tsc`. Success.
5.  **Brain:** Updates Registry. Persists Checkpoint.

---

## 5. Decision Log (The "Why")

- **Why LangGraph for Legs?** It allows for a stateful "Correction Cycle" that is separate from the main Conductor.
- **Why Symmetrical shared/schema?** It forces the Frontend and Backend to speak the same language *from the first line of code*.
- **Why Map-Reduce Context?** It solves the "Token Limit" problem for projects with 100+ screens.

---

---

## 6. Deep Dive: Inside the Engine (Why it is Battle-Tested)

You asked: *"Do I need to read the open-source code to understand how it works?"*
**Answer:** No, but understanding the **ReAct Pattern** (Reason + Act) explains why these pre-built loops are so reliable.

### The "Source Code" of the Agent's Brain
When you use `createReactAgent`, LangGraph wraps your tools in a system prompt that looks like this (simplified):

```text
You are a coding assistant.

TOOLS:
- write_file(path, content): Writes code.
- run_command(cmd): Runs a terminal command.

PROTOCOL:
1. Thought: Analyze the user's request.
2. Action: Call a tool.
3. Observation: Read the tool output (even errors).
4. Final Answer: When the task is done.

history: [User: "Build a button"]
Thought: "I need to generic a React component."
Action: write_file("Button.tsx", "...")
Observation: "Error: Missing import React"
Thought: "Ah, I forgot the import. I will fix it."
Action: write_file("Button.tsx", "import React...")
```

**Why we use a pre-built loop:**
- **Parsing:** Capturing the difference between `Thought:` and `Action:` is tricky regex work. LangGraph handles this edge case.
- **Error Handling:** If the LLM generates invalid JSON for a tool, LangGraph automatically feeds the parse error back to the LLM so it can try again.

---

## 7. Open Source Implementation Guide

To implement this today, use these specific repos:
1.  **Engine:** [LangGraph (JS/Python)](https://github.com/langchain-ai/langgraph) - For the iterative coding loop.
2.  **Librarian:** [Figma MCP Server](https://github.com/modelcontextprotocol/servers) - For the surgical context.
3.  **Controller:** A standard Node.js project using `fs` and `child_process`.

---

> [!NOTE]
> This architecture is **Symmetrical**. We do not build the UI and then "plug in" the data. We build the **Shared Types** first (Phase 4), ensuring the code behaves like an Integrated Circuit from the start.
