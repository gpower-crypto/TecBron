# Implementation Plan: Figma-to-Fullstack Agentic Execution

This plan refines the finalized architecture by defining exactly how the **Agentic Loop** works, where it lives, and which open-source tools to "inject" to avoid reinventing the wheel.

## 1. High-Level Concept: The "Recursive Loop" Pattern

The system uses two distinct levels of loops to manage complexity and context:

### A. The Project Loop (The Controller/Conductor)
- **Role:** Deterministic Manager.
- **Responsibility:** Reads the Master Plan, checks dependencies, selects the next task (e.g., "Build UserCard"), and feeds it to the Engine.
- **Logic:** `while(has_tasks) { next = get_next(); result = engine.run(next); update_status(result); }`

### B. The Coding Loop (The Engine/Agentic Loop)
- **Role:** Iterative Executor.
- **Responsibility:** Takes a specific task, writes code, checks for errors, and retries until success or failure.
- **Logic:** `Plan -> Execute -> Verify -> Reflect -> Repeat`.

---

## 2. Proposed Open-Source "Injectable" Engines

To avoid building the "Coding Loop" from scratch, I recommend these options based on your needs:

| Tool | Best For | Role in your Architecture |
| :--- | :--- | :--- |
| **[LangGraph](https://www.langchain.com/langgraph)** | Custom control & observability. | The **Engine**. You define a "Coding Node" that has tools (`write_file`, `exec`). It handles the stateful loop of "fixing its own bugs." |
| **[OpenHands](https://github.com/All-Hands-AI/OpenHands)** | Full "Agent-in-a-Box". | The **Engine**. You send it a prompt + Figma JSON slice, and it works in a sandbox until the task is done. |
| **[PydanticAI](https://github.com/pydantic/pydantic-ai)** | Type-safe, production logic. | The **Engine**. Great for building the Controller-to-Engine bridge with strict data schemas. |

> [!IMPORTANT]
> I recommend **LangGraph** for## Phase 1: The Context Layer (Ingestion) [ ]
- [x] Implement `context-router`
- [x] Setup `fs-mcp`
- [ ] Implement `figma-mcp` (Hybrid Strategy: Custom Server + GLips Transformers)
    - [ ] Port `transformers/layout.ts` (AutoLayout -> Flexbox)
    - [ ] Implement Dynamic Auth Middleware
- [ ] Verify with a sample Figma file

## Phase 2: The Conductor (The Brain) [x]
- [x] Implement `product.md` & `plan.md` generator
- [x] Build the CLI entry point (`/conductor`)
al Question": Should you manage the loop yourself (Deterministic Conductor) or let a single agent follow a prompt (Agentic Orchestrator)?

### Option A: The "Super Agent" (Single-Session Agentic Loop)
*How it works:* You give **OpenHands** or **Claude Code** a prompt: *"Here is a map of 50 frames. Use your MCP tools to fetch them one-by-one and build them. Check for errors as you go."*

| Pros | Cons |
| :--- | :--- |
| **Simpler to Start:** Just one system prompt. | **Context Drift:** After frame 30, the agent might "forget" naming conventions from frame 1. |
| **Emergent Logic:** The agent can decide to build Frame B before Frame A if it sees a pattern. | **State Fragility:** If the session crashes, resuming exactly where it left off is much harder. |
| **"Vibe" Driven:** Feels more like working with a human partner. | **Costly Tokens:** Every iteration requires re-sending the accumulated history of "I already built X, Y, Z." |

### Option B: The "Deterministic Conductor" (State Machine + Agents)
*How it works:* Your Node.js script iterates a list. For each item, it spawns a *fresh* "Worker Agent" session.

| Pros | Cons |
| :--- | :--- |
| **Checkpoints:** If frame 30 fails, you still have 29 perfect files saved to disk + registry. | **More Boilerplate:** You have to write the ~150 lines of "Conductor" code. |
| **Parallelism:** You can build 5 components at once using 5 separate API calls. | **Rigid:** If the Master Plan has a mistake, the Conductor will blindly follow it. |
| **Consistent Quality:** Every component gets a "Clean Room" context (no history of previous errors). | |

> [!TIP]
> **My Recommendation:** For "10-15 Figma files" or "50 frames", go with **Option B**. 
> Scaling an LLM to build 50 files in a single context window is like asking a human to build a skyscraper without blueprints, just "looping through the materials." They will inevitably lose track of the big picture.

---

## 4. Detailed Architecture Details

### Context Surgery (The Scaling Solution)
To handle 50+ Figma frames, you **must not** pass the whole file to the LLM. 
1. **The Conductor** identifies the `nodeId` for the current task.
2. **The MCP Server** (Librarian) fetches *only* that node's filtered JSON.
3. **The Engine** receives ~10KB of surgical JSON instead of 50MB of file data.

### The Coding Agent's "Internal" Loop
The Engine (LangGraph) should follow this node sequence:
1. **Task Analysis:** Read Figma JSON + Schema.
2. **Drafting:** Write code to `tmp/path`.
3. **Validation:** Run `tsc` or `npm run build`.
4. **Correction:** If fail, feed error back to LLM and loop back to step 1.
5. **Finalize:** Move file to `src/` and notify Conductor.

---

## 4. Verification Plan

### Automated Tests
- **Surgical Fetch Test:** Verify that the MCP server returns a valid, filtered JSON for a specific nodeId without fetching the whole file.
- **Loop Termination Test:** Verify that the Coding Agent (Engine) fails gracefully (escalates to human) after 3 unsuccessful attempts at a single component.
- **Dependency Order Test:** Verify that the Controller's topological sort correctly orders `Button` before `Navbar`.

### Manual Verification
- **Log Inspection:** Review the "Thought Process" logs exported by the Engine to ensure it is actually reflecting on errors rather than just guessing.
- **Checkpoint Resume:** Manually kill the process mid-build and ensure it resumes from the last successful component.
