# Universal Conductor - Unified Pipeline Guide

## Overview

The Unified Pipeline provides **a single entry point** for all code generation requests, automatically routing to the most appropriate pipeline based on request analysis.

### Two Pipelines, One Interface

```
                    ┌─────────────────┐
                    │  User Request   │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Router (AI)    │  ← Analyzes complexity
                    └────────┬────────┘
                             │
                  ┌──────────┴──────────┐
                  │                     │
         ┌────────▼────────┐   ┌───────▼──────┐
         │ Quick Pipeline  │   │ Full Pipeline│
         │ (<30s)          │   │ (planning)   │
         └────────┬────────┘   └───────┬──────┘
                  │                     │
                  └──────────┬──────────┘
                             │
                    ┌────────▼────────┐
                    │  Generated Code │
                    └─────────────────┘
```

---

## Quick Start

### 1. Installation

```bash
npm install
```

### 2. Environment Setup

Create `.env`:
```env
GOOGLE_API_KEY=your_gemini_api_key_here
FIGMA_API_TOKEN=your_figma_token_here  # Optional, only for Figma pipeline
```

### 3. Generate Code

**Simple Request (Auto-routes to Quick Pipeline):**
```bash
conductor generate --prompt "build a login form"
```

**Figma Design (Auto-routes to Full Pipeline):**
```bash
conductor generate --file-key YOUR_FIGMA_FILE_KEY
```

**Shorthand:**
```bash
conductor generate "create a product card component"
```

---

## Pipeline Details

### Quick Pipeline ⚡

**Best for:**
- Single components: buttons, forms, cards
- Simple pages: landing pages, 404 pages
- Straightforward requirements
- No planning needed

**Characteristics:**
- ⚡ **Fast**: Completes in <30 seconds
- 🎯 **Direct**: No planning phase, straight to code
- 🧱 **Template-based**: Builds on pre-configured base project
- 🔧 **Efficient**: Lower recursion limit (30 vs 150)

**Example Requests:**
```bash
# Components
conductor generate "build a login form with email and password"
conductor generate "create a product card with image, title, price"
conductor generate "make a loading spinner component"

# Simple Pages
conductor generate "404 error page with back button"
conductor generate "landing page with hero section and CTA"
conductor generate "contact form page"
```

### Full Pipeline 🏗️

**Best for:**
- Figma designs (any complexity)
- Multi-page applications
- Complex state management
- Architectural decisions needed
- Multiple interconnected features

**Characteristics:**
- 📊 **Planned**: Architect → Planner → Orchestrator
- 🎨 **Design-driven**: Deep Figma integration
- 🗺️ **Flow-based**: Builds in logical order
- 💾 **Resumable**: Build registry for progress tracking

**Example Requests:**
```bash
# Figma Files
conductor generate --file-key abc123xyz

# Complex Apps (text prompt, but forces full pipeline)
conductor generate --full --prompt "build an e-commerce site with cart and checkout"
conductor generate --full --prompt "create a blog with authentication and comments"
```

---

## CLI Usage

### Commands

```bash
# UNIFIED COMMAND (Recommended)
conductor generate --prompt "your request"
conductor generate --file-key <figma-file-key>
conductor generate "your request"  # Shorthand

# Options
--quick   # Force quick pipeline (skip planning)
--full    # Force full pipeline (with planning)

# LEGACY COMMANDS (Manual steps)
conductor ingest <file-key>   # Phase 0: Fetch Figma data
conductor plan <file-key>     # Phase 1: Generate plan
conductor build <file-key>    # Phase 2: Execute build
```

### Examples

```bash
# Auto-routing (recommended)
conductor generate "build a login form"
conductor generate --file-key abc123xyz

# Force specific pipeline
conductor generate --quick "build a dashboard"  # Forces quick (might fail if too complex)
conductor generate --full "build a button"      # Forces full (overkill but works)

# Shorthand
conductor generate "create a navbar with logo and links"
```

---

## Programmatic API

### Basic Usage

```typescript
import { ConductorAPI } from './conductor/api.js';

const api = new ConductorAPI();

// Simple generation
const result = await api.generate({
  prompt: "build a login form"
});

console.log(result.outputDir);  // output-quick-2026-02-13T12-00-00
```

### With Progress Callback

```typescript
const result = await api.generate({
  prompt: "create a dashboard",
  onProgress: (message) => {
    console.log(`[Progress] ${message}`);
  },
  onComplete: (result) => {
    console.log('✅ Complete!', result.outputDir);
  },
  onError: (error) => {
    console.error('❌ Failed:', error.message);
  }
});
```

### Convenience Methods

```typescript
// Force quick generation
const result = await api.quick("build a button");

// Force Figma pipeline
const result = await api.fromFigma("abc123xyz");
```

### Express.js Integration

```typescript
import express from 'express';
import { createExpressEndpoint } from './conductor/api.js';

const app = express();
app.use(express.json());

app.post('/api/generate', createExpressEndpoint());

app.listen(3000);
```

**Request:**
```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "build a login form"}'
```

**Response:**
```json
{
  "success": true,
  "pipeline": "quick",
  "outputDir": "output-quick-2026-02-13T12-00-00",
  "duration": 28500,
  "filesCreated": [
    "src/components/LoginForm.tsx",
    "src/pages/Login.tsx"
  ]
}
```

### Serverless (Vercel, Netlify, AWS Lambda)

```typescript
// api/generate.ts
import { createServerlessHandler } from '../conductor/api.js';

export default createServerlessHandler();
```

---

## Router Logic

The Router uses AI analysis to decide which pipeline to use:

### Decision Factors

1. **Input Type**:
   - Figma file → Always Full Pipeline
   - Text prompt → Analyze complexity

2. **Complexity Keywords**:
   - **Simple**: component, button, form, card, page, landing, 404
   - **Complex**: app, dashboard, multi-page, authentication, checkout, flow

3. **Length Heuristic**:
   - <15 words → Likely simple
   - >15 words with details → Likely complex

4. **AI Analysis**:
   - Gemini 2.0 Flash analyzes request
   - Returns confidence score (0-1)
   - Provides reasoning

### Override Router Decision

```bash
# Force quick (even if router says full)
conductor generate --quick "build a complex dashboard"

# Force full (even if router says quick)
conductor generate --full "build a button"
```

---

## Architecture

### File Structure

```
conductor/
├── router.ts               # AI-powered routing logic
├── quick-builder.ts        # Quick generation pipeline
├── unified-pipeline.ts     # Main orchestrator
├── api.ts                  # Programmatic API interface
├── cli.ts                  # CLI interface (updated)
│
├── orchestrator.ts         # Full pipeline orchestrator
├── planner.ts              # Full pipeline planner
├── flow-mapper.ts          # Full pipeline flow mapper
└── utils/
    └── logger.ts           # Logging utility
```

### Key Components

**Router** (`router.ts`):
- Analyzes requests
- Decides pipeline
- Returns confidence score

**Quick Builder** (`quick-builder.ts`):
- Minimal setup
- Direct code generation
- No planning phase
- <30 second completion

**Unified Pipeline** (`unified-pipeline.ts`):
- Single entry point
- Routes to appropriate pipeline
- Handles both text and Figma

**API** (`api.ts`):
- Programmatic interface
- Express/serverless integration
- Progress callbacks
- Type-safe

---

## Output Structure

### Quick Pipeline Output

```
output-quick-2026-02-13T12-00-00/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── lib/
│   │   └── utils.ts
│   ├── components/
│   │   ├── ui/              # shadcn primitives
│   │   └── LoginForm.tsx    # Your component
│   └── pages/
│       └── Login.tsx        # Your page
└── node_modules/ → symlink to .shared-node-modules
```

### Full Pipeline Output

```
output-2026-02-13T12-00-00/
├── .build-registry-abc123.json  # Build state
├── package.json
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn primitives
│   │   ├── ProductCard.tsx
│   │   ├── CartItem.tsx
│   │   └── ...
│   └── pages/
│       ├── Landing.tsx
│       ├── ProductDetail.tsx
│       ├── Cart.tsx
│       └── ...
└── output/
    └── internal_plan_abc123.json
```

---

## Performance

### Quick Pipeline

- **Average Time**: 15-30 seconds
- **Recursion Limit**: 30
- **API Calls**: 3-8 calls
- **Suitable For**: 90% of simple requests

### Full Pipeline

- **Average Time**: 5-15 minutes
- **Recursion Limit**: 150
- **API Calls**: 50-200 calls
- **Suitable For**: Complex apps, Figma designs

---

## Troubleshooting

### Router chooses wrong pipeline

**Problem**: Router picks "full" for a simple request

**Solution**: Force quick pipeline
```bash
conductor generate --quick "your request"
```

### Quick pipeline fails (too complex)

**Problem**: Request is too complex for quick generation

**Solution**: Use full pipeline
```bash
conductor generate --full "your request"
```

### Base project setup fails

**Problem**: npm install fails during first run

**Solution**:
1. Check internet connection
2. Delete `.shared-node-modules` and try again
3. Run `npm install` manually in output directory

### TypeScript validation errors

**Problem**: Generated code has type errors

**Solution**:
- Non-fatal for quick builds (warnings only)
- Check output for specific errors
- Report to improve system prompt

---

## Best Practices

### 1. Be Specific in Prompts

**❌ Vague:**
```
"make a form"
```

**✅ Specific:**
```
"build a login form with email and password fields, a submit button, and error handling"
```

### 2. Use Quick for Iteration

Start with quick pipeline to rapidly prototype, then use full pipeline for production:

```bash
# Prototype
conductor generate "build a product card"

# Refine
conductor generate "build a product card with hover effects and add to cart"

# Production (from Figma)
conductor generate --file-key abc123xyz
```

### 3. Leverage Existing Components

Quick pipeline builds on base template with core shadcn components already installed:
- button, input, card, badge, separator, label

Just reference them in your prompt:
```
"build a login form using existing button and input components"
```

### 4. Monitor Output

Check generated files for quality:
```bash
cd output-quick-2026-02-13T12-00-00
npm run dev
```

---

## Roadmap

### Phase 1: Foundation ✅
- [x] Router logic
- [x] Quick Builder
- [x] Unified Pipeline
- [x] CLI integration
- [x] API interface

### Phase 2: Enhancement (Next)
- [ ] Post-build validation (tsc --noEmit feedback loop)
- [ ] Improved component deduction
- [ ] Better error recovery
- [ ] Parallel flow execution (full pipeline)

### Phase 3: Platform (Future)
- [ ] Web UI
- [ ] Sandpack preview
- [ ] Version history
- [ ] GitHub sync
- [ ] One-click deploy

---

## Examples

### Example 1: Login Form

**Request:**
```bash
conductor generate "build a login form with email, password, and remember me checkbox"
```

**Pipeline**: Quick (auto-detected)

**Output:**
```
output-quick-2026-02-13T12-00-00/
└── src/
    ├── components/
    │   └── LoginForm.tsx
    └── pages/
        └── Login.tsx
```

**Time**: ~18 seconds

---

### Example 2: E-commerce from Figma

**Request:**
```bash
conductor generate --file-key abc123xyz
```

**Pipeline**: Full (Figma file)

**Output:**
- 15 components
- 8 pages
- Full routing
- 6 flows

**Time**: ~8 minutes

---

### Example 3: Dashboard (Force Quick)

**Request:**
```bash
conductor generate --quick "build a dashboard with sidebar and charts"
```

**Pipeline**: Quick (forced)

**Result**: May succeed for simple dashboard, or fail if too complex

**Fallback**: Remove `--quick` to let router decide

---

## Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Docs**: [docs/](../docs/)
- **Examples**: [examples/](../examples/)

---

**Last Updated**: February 13, 2026
**Version**: 2.0.0 (Unified Pipeline)
