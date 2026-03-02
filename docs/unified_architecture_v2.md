# Universal Conductor Architecture v2.0
## Figma-to-Fullstack with Flow-Based Iterative Building

**Last Updated:** 2025-12-31  
**Status:** Production-Ready Blueprint

---

## 1. Core Philosophy

### "Brain, Legs, Eyes, Memory"

| Component | Type | Role | Implementation |
|-----------|------|------|----------------|
| **Brain (Conductor)** | Deterministic | Project manager: holds state, tracks registry, decides "what's next?" | ~200 lines TypeScript |
| **Legs (Engine)** | Agentic | Worker: executes tasks via LangGraph ReAct loop, makes coding decisions | LangGraph (pre-built) |
| **Eyes (Librarian)** | Deterministic | Context provider: fetches simplified Figma JSON on-demand | Custom (figma-modules) |
| **Memory (Registry)** | Deterministic | Tracks what's built, component interfaces, build state | JSON/SQLite |

### Key Principles

1. **Inject, Don't Reinvent** - Use battle-tested agentic loops (LangGraph), build orchestration layer
2. **Flow-Based Building** - Build by user flows (Auth → Browsing → Checkout), not alphabetically
3. **Surgical Context** - Feed simplified JSON to agent, not full Figma dumps
4. **Iterative Discovery** - Discover components as we build, not predict upfront
5. **State Tracking** - Conductor maintains registry to avoid rebuilding

---

## 2. Tech Stack

```
┌──────────────────────────────────────────────────────┐
│               ORCHESTRATION  LAYER                   │
├──────────────────────────────────────────────────────┤
│  Conductor: TypeScript (State Machine)               │
│  Engine: LangGraph (ReAct Agent)                     │
│  Model: Gemini 2.0 Flash / Claude 3.5 Sonnet        │
└────────────────────┬─────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────┐
│               CONTEXT LAYER (MCP)                    │
├──────────────────────────────────────────────────────┤
│  Librarian: Figma data fetcher (simplified JSON)    │
│  Cache: /cache/figma-{id}/(structure|styles|nodes)  │
│  Tools: get_structure, get_styles, get_node         │
└────────────────────┬─────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────┐
│                OUTPUT LAYER                          │
├──────────────────────────────────────────────────────┤
│  Frontend: Next.js + Tailwind + shadcn/ui           │
│  Backend: Next.js API Routes + Drizzle + PostgreSQL │
│  Shared: shared/schema.ts + shared/routes.ts        │
└──────────────────────────────────────────────────────┘
```

---

## 3. The Complete Workflow

### Phase 0: Ingestion & Caching (Librarian)

**Goal:** Cache Figma data for offline use  
**Agentic:** ❌ No  
**API Calls:** 1 (depth=3 only)
**Depth Strategy:** 🔍 **Shallow (depth=3)** - enough for structure, not enough for full details

**Why depth=3?**
- ✅ Fast (single API call)
- ✅ Shows page structure (Frame → Sections → Top-level elements)
- ✅ Detects explicit components (Header, Footer instances)
- ❌ **Does NOT show**: button labels, form field names, input types, deep text content

**What we get at depth=3:**
```
Landing Frame (depth 0)
├─ Header Instance (depth 1)
├─ Section 01 (depth 2)
│  ├─ Hero Container (depth 3) ← STOPS HERE
│  │  └─ ??? (invisible - need deep fetch)
├─ Section 02 (depth 2)
│  ├─ Product Grid (depth 3) ← STOPS HERE
└─ Footer Instance (depth 1)
```

**Actions:**
1. Fetch file via `GET /v1/files/{key}?depth=3`
2. Simplify using [simplifyRawFigmaObject()](file:///c:/Users/Mohan%20Krishna/.gemini/antigravity/scratch/universal-conductor/external/Figma-Context-MCP/src/extractors/design-extractor.ts#14-44):
   - Strip vector paths, image data
   - Deduplicate styles → reference tokens
   - Preserve structure, layout, text
3. Cache outputs:
   ```
   cache/figma-{fileKey}/
   ├─ structure.json     # Frame list (2KB)
   ├─ styles.json        # Design tokens (3KB)
   ├─ full-simplified-data.json  # All frames at depth-3 (95KB)
   └─ nodes/             # Deep fetches cached here (DURING PHASE 4)
   ```

**Important:** The `nodes/` directory is EMPTY after Phase 0. It's populated in Phase 4 as we build each frame.

---

### Phase 0.5: User Intent & Configuration (Agentic Discovery)

**Goal:** Understand user intent through natural conversation  
**Agentic:** ✅ Yes (LLM-driven conversation)

**How it works:**
An **Agentic Interviewer** (LLM) conducts a dynamic conversation with the user to gather requirements. Not a rigid questionnaire - adapts based on answers.

**Example Conversation:**
```
🤖 Agent:
"I've analyzed your Figma file 'Fashion E-commerce Website'.
I found 16 frames including Landing, Product Detail, Cart, Login, etc.

What are you trying to build?"

👤 User:
"An online store for selling fashion products"

🤖 Agent:
"Got it - e-commerce site. Do you need:
 a) Just the frontend (no real backend)
 b) Full-stack with database and checkout"

👤 User:
"Full-stack"

🤖 Agent:
"Perfect. I see authentication-related frames (Login, Signup).
Which auth approach would you prefer?
 a) NextAuth.js (supports Google, GitHub, etc.)
 b) Supabase Auth (includes user management UI)
 c) Clerk (developer-friendly, hosted)
 d) Custom JWT tokens"

👤 User:
"NextAuth with Google login"

🤖 Agent:
"Great. For payments, I see a checkout flow.
Do you need payment processing?
 a) Yes - Stripe
 b) Yes - PayPal  
 c) Not yet - just build the UI for now"

👤 User:
"Yes, Stripe"

🤖 Agent:
"Perfect. For the database schema:
 a) I'll analyze the UI and suggest tables (you review before building)
 b) You already have a schema defined
 c) Hybrid - you give me core tables, I fill in details"

👤 User:
"Option A - suggest from UI"

🤖 Agent:
"Understood. Last question - which frames should I skip?
I see some design system docs (Typography, Color Palette, Icons).
These are usually just references, not actual pages to build."

👤 User:
"Yes, skip those"

🤖 Agent:
"Perfect! Let me create a plan for you to review..."
```

**What Agent Asks (Critical Decisions Only):**
- ✅ Project scope (frontend/fullstack/backend)
- ✅ Tech stack (Next.js, React, etc.)
- ✅ **Auth provider** (when auth flow detected)
- ✅ **Payment provider** (when checkout flow detected) 
- ✅ **Email service** (when forms detected)
- ✅ Database/schema approach
- ✅ Which frames to skip

**What Agent DOES NOT Ask:**
- ❌ Build order (we decide internally)
- ❌ Component dependencies (we discover)
- ❌ API route structure (we infer)
- ❌ Technical implementation details

**Output:** `user_requirements.json` (internal)
```json
{
  "projectType": "fullstack",
  "description": "E-commerce site for fashion products",
  "techStack": {
    "frontend": { "framework": "nextjs-app", "styling": "tailwind", "uiLibrary": "shadcn" },
    "backend": { "runtime": "nextjs-api", "database": "postgresql", "orm": "drizzle" }
  },
  "criticalDecisions": {
    "auth": { "provider": "nextauth", "methods": ["google"] },
    "payments": { "provider": "stripe" },
    "emailService": "resend"
  },
  "schemaApproach": "infer",
  "framesToSkip": ["Typography", "Color Palette", "Icons", "License"]
}
```

---

### Phase 1: Internal Planning (Flow Mapper)

**Goal:** Create internal build plan  
**Agentic:** ✅ Yes (LLM analyzes flows)  
**Input:** Depth-3 cache + user_requirements.json  
**Visibility:** 🔒 **Internal only** (user doesn't see this)

**What Planner DOES:**
- ✅ Identifies semantic flows from frames
- ✅ Detects explicit components (Header, Footer instances)
- ✅ **Determines build order** based on dependencies
- ✅ Maps which frames belong to which flows

**What Planner DOES NOT:**
- ❌ Infer database schema
- ❌ Discover mini-components
- ❌ Map all API routes

**Prompt to Engine:**
```
You are a technical architect. Analyze this Figma structure and create an internal build plan.

INPUT:
- User Requirements: ${user_requirements}
- Frames: [Landing, Product Detail, Cart, Login, Signup, ...]
- Explicit Components: [Header (4:69), Footer (4:595)]

TASK:
1. Group frames into semantic flows
2. Determine dependencies (Auth must come before Profile)
3. Set build priority based on dependencies
4. Identify explicit components that are reused

OUTPUT (internal_plan.json):
{
  "flows": [...],
  "buildOrder": [...],  // Technical order
  "components": [...]
}
```

**Output:** `internal_plan.json` (🔒 Internal)

```json
{
  "flows": [
    {
      "id": "auth",
      "name": "Authentication",
      "frames": ["Login", "Signup", "Forgot Password"],
      "frameIds": ["6:1", "6:2", "6:3"],
      "buildPriority": 1,
      "dependencies": [],
      "provides": ["user session", "auth state"]
    },
    {
      "id": "browse",
      "name": "Product Browsing",
      "frames": ["Landing", "Listing", "Product Detail"],
      "frameIds": ["4:181", "10:2275", "10:3394"],
      "buildPriority": 2,
      "dependencies": [],
      "provides": ["product display", "search"]
    },
    {
      "id": "purchase",
      "name": "Purchase Flow",
      "frames": ["Cart", "Checkout"],
      "frameIds": ["11:2105", "13:1"],
      "buildPriority": 3,
      "dependencies": ["auth", "browse"],
      "provides": ["cart management", "order processing"]
    }
  ],
  "buildOrder": ["auth", "browse", "purchase"],
  "explicitComponents": [
    { "name": "Header", "id": "4:69", "usedInFrames": 8 },
    { "name": "Footer", "id": "4:595", "usedInFrames": 6 }
  ]
}
```

---

### Phase 1.5: User-Facing Plan Generation

**Goal:** Create narrative plan for user review  
**Agentic:** ✅ Yes (LLM writes narrative)  
**Input:** internal_plan.json + user_requirements.json  
**Visibility:** 👁️ **User sees and approves this**

**What goes in user-facing plan:**
- ✅ High-level description of what we'll build
- ✅ Semantic flows explained in plain language
- ✅ Key features and integrations
- ✅ Tech stack summary
- ✅ What user can edit

**What does NOT go in user-facing plan:**
- ❌ Build order (internal logic)
- ❌ Frame IDs (technical details)
- ❌ Component dependencies (implementation)
- ❌ File structure (premature)

**Prompt to Engine:**
```
Create a user-friendly narrative plan document.

INPUT:
- User said: "E-commerce site for fashion products"
- Tech Stack: Next.js + Tailwind + shadcn/ui + PostgreSQL
- Auth: NextAuth with Google
- Payments: Stripe
- Flows: Authentication, Product Browsing, Purchase

OUTPUT:
A markdown document explaining:
1. Project overview
2. Features we'll build
3. Tech stack chosen
4. Key integrations
5. What user can modify

Tone: Clear, non-technical, focus on value
```

**Output:** `build_plan.md` (👁️ User sees this)

```markdown
# Fashion E-commerce Build Plan

## Overview
We'll build a full-stack e-commerce platform for selling fashion products, with authentication, product browsing, shopping cart, and Stripe checkout.

## Features

### Authentication & User Accounts
- Google Sign-In (via NextAuth)
- User profiles
- Password reset flow

**What you can customize:**
- Add more sign-in providers (GitHub, Facebook, etc.)
- Modify user profile fields

### Product Catalog
- Landing page with featured products
- Product listing with filtering
- Detailed product pages with images and descriptions
- Search functionality

**What you can customize:**
- Product attributes (size, color, material)
- Filtering options
- Sort order

### Shopping & Checkout
- Shopping cart management
- Stripe checkout integration
- Order confirmation

**What you can customize:**
- Shipping options
- Tax calculations
- Discount codes

## Tech Stack
- **Frontend:** Next.js 14 (App Router) + Tailwind CSS
- **UI Components:** shadcn/ui
- **Backend:** Next.js API Routes
- **Database:** PostgreSQL with Drizzle ORM
- **Authentication:** NextAuth.js (Google OAuth)
- **Payments:** Stripe
- **Email:** Resend

## Database
We'll analyze your UI and suggest a database schema including:
- Users (managed by NextAuth)
- Products (name, price, images, inventory)
- Orders & Order Items
- Cart Items
- Reviews (if applicable)

You'll review and approve the schema before we build.

## What Happens Next
1. You review this plan
2. Make any changes you want (edit this document)
3. We'll set up the project foundation
4. Build features iteratively
5. You can test after each feature

## Questions or Changes?
Edited this document with:
- Features to add/remove
- Tech stack changes
- Integration preferences
```

---

### Phase 2: User Approval

**Goal:** User reviews and approves narrative plan  
**Agentic:** ❌ No (human review)

**What user sees:**
- 📄 `build_plan.md` - Narrative explanation of what we'll build

**What user can do:**
1. ✅ Approve as-is
2. ✏️ Edit the document  
   - Add/remove features
   - Change tech choices
   - Modify integrations
3. 💬 Ask questions
4. ❌ Reject and restart

**What user does NOT see:**
- 🔒 `internal_plan.json` (build order, dependencies)
- 🔒 Frame IDs and technical mapping
- 🔒 Component dependency graph

**After approval:**
- Agent reads user's edits
- Updates `internal_plan.json` if needed
- Proceeds to foundation setup

---

### Phase 3: Foundation Setup

**Goal:** Scaffold project structure  
**Agentic:** ✅ Yes (Engine handles errors)

**Actions (Conductor triggers Engine for each):**

1. **Install Dependencies:**
   ```bash
   npx create-next-app@latest ./app --typescript --tailwind --app
   cd app && npm install drizzle-orm postgres
   ```

2. **Install shadcn/ui Primitives:**
   ```bash
   npx shadcn-ui@latest init
   npx shadcn-ui@latest add button input card badge avatar dialog
   ```

3. **Generate Tailwind Config** (from styles.json):
   ```typescript
   // Engine writes tailwind.config.ts
   {
     colors: {
       primary: '#000',
       accent: '#D0021B',
       // ... from styles.json
     },
     fontFamily: {
       sans: ['Inter', 'sans-serif'],
       // ... from styles.json
     }
   }
   ```

4. **Generate Shared Schema** (if user provided):
   ```typescript
   // shared/schema.ts
   export const users = pgTable('users', {
     id: uuid('id').primaryKey(),
     email: text('email').notNull().unique(),
     // ... from user's schema
   });
   ```

5. **Setup Project Structure:**
   ```
   app/
   ├─ components/
   │  ├─ ui/           # shadcn primitives
   │  └─ custom/       # Discovered components go here
   ├─ app/
   │  ├─ (auth)/       # Auth flow pages
   │  ├─ (browse)/     # Browsing flow pages
   │  └─ api/          # API routes
   ├─ lib/
   │  └─ db.ts         # Drizzle setup
   └─ shared/
      └─ schema.ts     # Shared types
   ```

---

### Phase 4: Iterative Builder (THE CORE)

**Goal:** Build flows iteratively  
**Agentic:** ✅ Yes (LangGraph ReAct loop)  
**Depth Strategy:** 🔍 **UNLIMITED** - fetch full depth per frame as we build

**Why unlimited depth in Phase 4?**
- ✅ See button labels ("Add to Cart" → POST /api/cart)
- ✅ See form field names (email, password → users table)
- ✅ See input types (email vs text vs number)
- ✅ See dropdown options (size: S, M, L, XL → enum)
- ✅ See all text content for accurate component generation

**API Call Strategy:**
- Phase 0: 1 call (depth=3, all frames)
- Phase 1: 0 calls (uses depth-3 cache)
- **Phase 4: 1 call per frame** (unlimited depth, on-demand)
  - Building 16 frames = 16 API calls
  - Each call fetches FULL structure for one frame
  - Result cached in `nodes/{frameId}.json` for reuse

#### The Flow-Based Build Loop

```typescript
// Conductor orchestrates
for (const flow of flowMap.flows.sortBy('buildPriority')) {
  console.log(`Building: ${flow.name}`);
  
  for (const frameId of flow.frameIds) {
    await buildFrame(flow, frameId);
  }
}

async function buildFrame(flow: Flow, frameId: string) {
  // STEP 1: Fetch DEEP (unlimited depth) data for THIS frame
  // This is different from Phase 0's depth-3 cache!
  const frameData = await librarian.getNodeDeep(frameId);
  // API: GET /v1/files/{key}/nodes?ids={frameId}
  // No depth limit - returns EVERYTHING
  
  // Cache for future use
  await cacheNode(frameId, frameData);
  
  // STEP 2: Check registry - what components do we have?
  const availableComponents = registry.listComponents();
  
  // STEP 3: Assemble context for Engine
  const context = {
    flow: flow.name,
    frame: frameData,      // FULL depth simplified JSON
    availableComponents,   // ["Header", "Footer", "Button", "Input", ...]
    techStack: projectConfig.techStack,
    schemaHints: projectConfig.providedSchema || {}
  };
  
  // STEP 4: Conductor triggers Engine with task
  const task = {
    type: 'BUILD_PAGE',
    prompt: buildPrompt(context),
    tools: ['write_file', 'read_file', 'run_command'],
    maxIterations: 10
  };
  
  // STEP 5: Engine executes (LangGraph ReAct loop)
  const result = await engine.execute(task);
  
  // STEP 6: Update registry
  registry.addPage({
    name: frameData.name,
    path: result.filePath,
    components: result.componentsUsed,
    newComponents: result.componentsCreated
  });
  
  // Add newly created components to registry
  result.componentsCreated.forEach(comp => {
    registry.addComponent(comp);
  });
}
```

#### Engine Prompt Structure

```
You are a fullstack engineer building a ${flow.name} page.

CONTEXT:
- Flow: ${flow.name}
- Frame: ${frame.name}
- Tech Stack: Next.js App Router + Tailwind + shadcn/ui
- Available Components: ${availableComponents.join(', ')}

FRAME STRUCTURE (Simplified JSON):
${JSON.stringify(frameData, null, 2)}

TASK:
1. Analyze the frame structure
2. Decide which components to reuse vs create
3. For NEW components:
   - Check if it matches shadcn/ui (Button, Input, etc.) → Use primitive
   - If custom → Create in components/custom/
4. For pages, use Next.js App Router conventions
5. Build the page by assembling components

RULES:
- ALWAYS check registry before creating new components
- Use existing components when possible
- Extract reusable patterns into components/custom/
- Follow Tailwind design tokens from config
- Type-check with: npx tsc --noEmit

OUTPUT:
- Write files
- Run validation
- Return: { componentsUsed: [...], componentsCreated: [...] }
```

#### Engine Execution (LangGraph ReAct Loop)

```mermaid
graph TD
    A[Engine receives task] --> B[Analyze frame JSON]
    B --> C{Component exists in registry?}
    C -->|Yes| D[Import existing component]
    C -->|No| E{Matches shadcn/ui primitive?}
    E -->|Yes| F[Use shadcn component]
    E -->|No| G[Create custom component]
    
    D --> H[Assemble page]
    F --> H
    G --> I[write_file components/custom/NewComponent.tsx]
    I --> J[run_command: npx tsc --noEmit]
    J -->|Error| K[Reflect on error]
    K --> I
    J -->|Success| L[Add to registry]
    L --> H
    
    H --> M[write_file app/page-name/page.tsx]
    M --> N[run_command: npx tsc --noEmit]
    N -->|Error| O[Reflect & fix]
    O --> M
    N -->|Success| P[Done - Return result]
```

---

### Phase 5: Schema Discovery (If user chose "infer")

**Goal:** Incrementally build database schema  
**Agentic:** ✅ Yes

**As Engine builds each frame:**
1. Detects form fields → suggests table columns
2. Detects lists → suggests relationships
3. Updates `discovered_schema.json`

**After each flow:**
- Conductor pauses
- Shows discovered schema to user
- User reviews/modifies
- Conductor commits to `shared/schema.ts`

**Example:**
```typescript
// Building Login page
Engine sees:
- Input (email type)
- Input (password type)

Suggests:
users table:
  - email: string (unique)
  - password_hash: string

// Building Product Detail page
Engine sees:
- Product name, price, image
- Reviews section with ratings

Suggests:
products table:
  - name, price, image_url, description

reviews table:
  - product_id → foreign key to products
  - rating, text, created_at
```

---

### Phase 6: Validation

**Goal:** Final QA  
**Agentic:** ❌ No (deterministic checks)

**Checks:**
1. `npx tsc --noEmit` (type check)
2. `npm run build` (build check)
3. `npm run lint` (linting)
4. Component registry complete?
5. All flows built?

---

## 4. The Registry (Conductor's Memory)

**File:** `output/registry.json`

```json
{
  "components": [
    {
      "name": "Header",
      "type": "EXPLICIT",  // From Figma component
      "figmaId": "4:69",
      "path": "components/custom/Header.tsx",
      "usedInPages": ["Landing", "Product Detail", "Cart", ...],
      "dependencies": ["Logo", "SearchBar", "Button"],
      "built": true
    },
    {
      "name": "ProductCard",
      "type": "DISCOVERED",  // Engine created this
      "path": "components/custom/ProductCard.tsx",
      "usedInPages": ["Landing", "Listing"],
      "dependencies": ["Button", "Badge"],
      "props": [
        { "name": "product", "type": "Product" },
        { "name": "onAddToCart", "type": "() => void" }
      ],
      "built": true
    },
    {
      "name": "Button",
      "type": "PRIMITIVE",  // shadcn/ui
      "path": "components/ui/button.tsx",
      "built": true
    }
  ],
  "pages": [
    {
      "name": "Landing",
      "flow": "Product Browsing",
      "path": "app/page.tsx",
      "components": ["Header", "Hero", "ProductGrid", "Footer"],
      "built": true
    }
  ],
  "flows": [
    {
      "name": "Authentication Flow",
      "status": "COMPLETE",
      "pagesBuilt": 3
    }
  ]
}
```

**Conductor uses registry to:**
- ✅ Avoid rebuilding components
- ✅ Track dependencies
- ✅ Resume from failure
- ✅ Show progress to user

---

## 5. Key Differences from Previous Designs

| Aspect | Old (Broken) | New (Correct) |
|--------|--------------|---------------|
| **Component Discovery** | Algorithmic pattern matching | **Agentic decision-making** |
| **Build Order** | Alphabetical or sampled | **Flow-based** (Auth → Browse → Checkout) |
| **Planning Scope** | Tries to predict everything | **Maps flows only** |
| **Schema** | Guessed upfront from depth-3 | **Discovered** during build OR **user-provided** |
| **Registry** | Not maintained | **Conductor tracks state** |
| **Context** | Full Figma dumps | **Simplified JSON per frame** |

---

## 6. Example: Building E-commerce App

```
Phase 0: Cache Figma (1 API call)
Phase 0.5: User Config
  → Full-stack
  → Next.js + Tailwind + shadcn/ui
  → PostgreSQL + Drizzle
  → Hybrid schema (user provides core tables)
  → Flows: Auth (1) → Browsing (2) → Purchase (3)
  → Skip: Typography, Icons, License frames

Phase 1: Flow Mapping
  → Engine maps 3 flows
  → Detects Header/Footer reuse

Phase 2: User Approves
  → ✓ Flows correct
  → ✓ Build order good

Phase 3: Foundation
  → Install Next.js, shadcn/ui
  → Generate tailwind.config.ts
  → Write shared/schema.ts (from user's schema)

Phase 4: Iterative Build
  
  Flow 1: Authentication (Priority 1)
    Frame: Login
      → Engine fetches Login frame JSON
      → Sees: email input, password input, submit button
      → Uses: Input (shadcn), Button (shadcn)
      → Creates: LoginForm component
      → Discovers: users.email, users.password_hash
      → Writes: app/(auth)/login/page.tsx
      → Updates registry
    
    Frame: Signup
      → Engine fetches Signup frame JSON
      → Uses: Input, Button, LoginForm (reuses structure)
      → Writes: app/(auth)/signup/page.tsx
      → Updates registry
  
  Flow 2: Product Browsing (Priority 2)
    Frame: Landing
      → Engine fetches Landing JSON
      → Sees: Header instance, product grid, footer instance
      → Builds Header component (from Figma id 4:69)
      → Discovers ProductCard pattern (repeating cards)
      → Creates: components/custom/ProductCard.tsx
      → Creates: components/custom/ProductGrid.tsx
      → Builds Footer component
      → Writes: app/page.tsx
      → Updates registry (Header, ProductCard, ProductGrid, Footer)
    
    Frame: Product Detail
      → Engine fetches Product Detail JSON
      → Uses: Header (from registry)
      → Uses: Footer (from registry)
      → Sees: product info, add to cart button, reviews
      → Creates: ProductGallery, ReviewList components
      → Discovers: products table, reviews table
      → Writes: app/products/[id]/page.tsx
      → Updates registry
  
  Flow 3: Purchase (Priority 3)
    Frame: Cart
      → Engine fetches Cart JSON
      → Uses: Header, Footer (from registry)
      → Sees: cart items list, checkout button
      → Creates: CartItem component
      → Discovers: cart_items table
      → Writes: app/cart/page.tsx
      → Updates registry

Phase 5: Schema Review
  → Conductor shows discovered schema
  → User reviews, approves
  → Conductor writes final shared/schema.ts

Phase 6: Validation
  → tsc --noEmit ✓
  → npm run build ✓
  → All flows complete ✓
```

**Total API Calls:** 1 (Phase 0) + 0 (Phase 1 uses cache) + 16 (Phase 4, one per frame)  
**Result:** Fully functional Next.js e-commerce app with 16 pages, typed schema, reusable components

---

## 7. Implementation Checklist

- [ ] Phase 0: Ingestion script (already exists)
- [ ] Phase 0.5: User config wizard (config-wizard.ts)
- [ ] Phase 1: Flow mapper (uses Gemini)
- [ ] Phase 2: Approval CLI
- [ ] Phase 3: Foundation setup agent
- [ ] Phase 4: Iterative builder
  - [ ] Conductor orchestration loop
  - [ ] LangGraph Engine integration
  - [ ] Registry management
  - [ ] Frame-by-frame build
- [ ] Phase 5: Schema discovery (if applicable)
- [ ] Phase 6: Validation checks

---

## 8. Success Criteria

✅ **Flows built in correct order**  
✅ **Components reused (not rebuilt)**  
✅ **Registry tracks all state**  
✅ **Engine makes decisions (not algorithm)**  
✅ **Simplified JSON fed to agent (not raw Figma)**  
✅ **User configuration respected**  
✅ **Can resume from failure (checkpoints)**

---

**This is the complete, production-ready architecture.**
