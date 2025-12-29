# Standard Agentic Architecture for Regular Prompts
## For Fullstack & Frontend-Only Generation

This document defines the architecture for handling **regular user prompts** — requests that do not involve large-scale design inputs (like 50 Figma frames).

---

## 1. When to Use This Architecture

| Use Case | Example Prompt | This Architecture? |
| :--- | :--- | :---: |
| Single Feature Request | "Add a dark mode toggle to my app." | ✅ Yes |
| Small App from Scratch | "Build a todo app with React and Express." | ✅ Yes |
| Single Page from Figma | "Here is a login page Figma frame, build it." | ✅ Yes |
| Large Figma Project | "Here are 50 Figma frames, build the whole app." | ❌ No (Use Definitive Architecture) |

---

## 2. The Core Loop: "ReAct" Pattern

Existing platforms (v0, Bolt, Lovable, Cursor, Claude Code) all use a variation of the **ReAct** (Reason + Act) loop.

```
┌─────────────────────────────────────────────────────────────┐
│                     USER PROMPT                             │
│  "Build a landing page with a hero section and pricing."    │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  1. REASON: LLM analyzes the request.                       │
│     → "I need to create 3 components: Header, Hero, Pricing"|
│     → "I'll use Tailwind for styling."                      │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  2. ACT: LLM calls tools to execute.                        │
│     → write_file("src/components/Header.tsx", "...")        │
│     → write_file("src/components/Hero.tsx", "...")          │
│     → write_file("src/App.tsx", "...")                      │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  3. OBSERVE: System runs validation.                        │
│     → run_command("npm run build")                          │
│     → If error, feed error back to step 1.                  │
└──────────────────────────┬──────────────────────────────────┘
                           │
           ┌───────────────┴───────────────┐
           │ Success?                      │
           ▼                               ▼
    ┌────────────┐                  ┌────────────┐
    │   DONE     │                  │  REFLECT   │
    │ (Output)   │                  │  (Loop)    │
    └────────────┘                  └─────┬──────┘
                                          │
                                          └──► Go to Step 1
```

---

## 3. Architecture: Frontend-Only

**Scenario:** User asks for a UI component or page without backend logic.

### Tools Needed
| Tool | Purpose |
| :--- | :--- |
| `write_file` | Create `.tsx`, `.css` files. |
| `read_file` | Read existing code for context. |
| `run_command` | Execute `npm run build` or `tsc`. |
| `browser_preview` | (Optional) Show live preview to user. |

### Flow
```mermaid
graph LR
    A[User Prompt] --> B[LLM Reasons]
    B --> C[write_file: Component.tsx]
    C --> D[run_command: npm run build]
    D -- Error --> B
    D -- Success --> E[Done / Preview]
```

### Example Prompt
> "Create a responsive pricing card with 3 tiers."

### LLM Actions
1. `write_file("src/components/PricingCard.tsx", "...")`
2. `run_command("npm run build")`
3. If error → Read error, fix, repeat. Else → Done.

---

## 4. Architecture: Fullstack

**Scenario:** User asks for a feature that involves UI + API + Database.

### Tools Needed
| Tool | Purpose |
| :--- | :--- |
| `write_file` | Create frontend, backend, and schema files. |
| `read_file` | Read existing code for context. |
| `run_command` | Execute build, lint, or test commands. |
| `run_sql` | (Optional) Execute database migrations. |

### Flow
```mermaid
graph TD
    A[User Prompt] --> B[LLM Reasons]
    B --> C[write_file: shared/schema.ts]
    C --> D[write_file: server/routes/feature.ts]
    D --> E[write_file: client/pages/Feature.tsx]
    E --> F[run_command: npm run build]
    F -- Error --> B
    F -- Success --> G[Done]
```

### Example Prompt
> "Add a user profile page that shows user data from the database."

### LLM Actions
1. `read_file("shared/schema.ts")` → Understand existing User model.
2. `write_file("server/routes/profile.ts", "...")` → Create GET /api/profile.
3. `write_file("client/src/pages/Profile.tsx", "...")` → Create UI.
4. `run_command("npm run build")` → Validate.

---

## 5. How Existing Platforms Implement This

| Platform | Loop Type | Key Feature |
| :--- | :--- | :--- |
| **v0 (Vercel)** | Single-pass generation + iteration. | Generates full component, user iterates via chat. |
| **Bolt.new** | ReAct loop in WebContainer. | Runs full Node.js env in browser, instant preview. |
| **Lovable** | ReAct loop + file tree. | Maintains project state across turns. |
| **Cursor** | IDE-integrated ReAct. | Deep context from open files and LSP. |
| **Claude Code** | Terminal-based ReAct. | Uses MCP tools for file/terminal access. |

> [!TIP]
> All of these are essentially the same loop: `Reason -> Act -> Observe -> Repeat`. The difference is in **context management** (how much code the LLM sees) and **validation** (how errors are fed back).

---

## 6. Key Differences from the Large-Scale Architecture

| Aspect | Regular Prompt | Large-Scale (50 Frames) |
| :--- | :--- | :--- |
| **Planning Phase** | Implicit (LLM decides on the fly). | Explicit (`master_plan.json` + Approval Gate). |
| **Context** | Full codebase in context (if small). | Surgical fetch (one node at a time). |
| **Conductor** | Not needed. LLM manages itself. | Required. Deterministic script manages order. |
| **Checkpointing** | Not needed. Single session. | Required. Resume from failure. |
| **Cost** | Low (1-5 LLM calls). | High (50+ LLM calls). |

---

## 7. When to Upgrade to the Full System

You should upgrade from this "Single Agent" loop to the "Conductor + Engine" architecture when:

1.  **Input Scale:** > 5 distinct pages or flows.
2.  **Reusability:** You see the same component appearing on multiple pages.
3.  **Schema Complexity:** The database has more than 3 tables.
4.  **Session Length:** The LLM starts "forgetting" earlier decisions.

---

## Summary

For **regular prompts**, you don't need the complex Conductor/Engine split. A single agentic loop with `write_file`, `read_file`, and `run_command` tools is sufficient.

```
User Prompt → LLM (Reason) → Tools (Act) → Validation (Observe) → Done/Loop
```

This is what v0, Bolt, Lovable, and Cursor do. The "Definitive Architecture" is only needed when the scale of the input overwhelms a single agent's context window.
