# Universal Conductor - Core Pipeline Structure

## Branch: `core-pipeline-clean`

This branch contains **only the essential agent pipeline** files, excluding generated outputs and the web UI.

---

## 📊 Summary Statistics

- **Total Essential Files**: 63
- **Core TypeScript Files**: 32
- **Documentation Files**: 19
- **Configuration Files**: 6

---

## 📁 Directory Structure

```
universal-conductor/
├── 📦 conductor/                    # Orchestration Layer (7 files)
│   ├── cli.ts                       # CLI entry point
│   ├── orchestrator.ts              # Main build orchestrator
│   ├── planner.ts                   # Strategic planner
│   ├── plan-writer.ts               # Plan documentation
│   ├── flow-mapper.ts               # Flow mapping logic
│   ├── errors.ts                    # Error definitions
│   └── utils/
│       └── logger.ts                # Logging utility
│
├── ⚙️ engine/                       # Agent Runtime (2 files)
│   ├── agent.ts                     # LangGraph ReAct agent
│   └── tools.ts                     # Agent tool definitions
│
├── 📡 context-layer/                # Figma Integration (20 files)
│   ├── router.ts                    # API request router
│   ├── fs-mcp.ts                    # File system MCP
│   ├── cache/
│   │   └── user_requirements.json   # Cached requirements
│   └── figma-modules/              # **ESSENTIAL** - Used by conductor/
│       ├── extractors/              # Data extraction (7 files)
│       │   ├── index.ts             # Main extractor exports
│       │   ├── built-in.ts          # Built-in extractors
│       │   ├── design-extractor.ts  # Design data extraction
│       │   ├── design-tokens.ts     # Token extraction
│       │   ├── node-walker.ts       # Tree traversal
│       │   ├── skeleton-extractor.ts# Structure extraction
│       │   └── types.ts             # Type definitions
│       ├── services/                # API services (1 file)
│       │   └── figma.ts             # Figma API client
│       ├── transformers/            # Data transformation (5 files)
│       │   ├── component.ts         # Component transforms
│       │   ├── effects.ts           # Effect transforms
│       │   ├── layout.ts            # Layout transforms
│       │   ├── style.ts             # Style transforms
│       │   └── text.ts              # Text transforms
│       └── utils/                   # Utilities (5 files)
│           ├── common.ts
│           ├── fetch-with-retry.ts
│           ├── identity.ts
│           ├── image-processing.ts
│           └── logger.ts
│
├── 🛠️ scripts/                      # Utility Scripts (3 files)
│   ├── ingest-figma.ts              # Manual Figma ingestion
│   ├── test-deduction.ts            # Test deduction logic
│   └── audit-coverage.ts            # Coverage auditing
│
├── 📚 docs/                         # Documentation (19 files)
│   ├── how_to_run.md                # ⭐ Usage instructions
│   ├── architecture.md
│   ├── definitive_architecture.md
│   ├── master_architecture.md
│   ├── implementation_plan.md
│   ├── figma_mcp_integration_guide.md
│   └── [other architecture docs...]
│
└── 📄 Root Configuration Files
    ├── package.json                 # Dependencies & scripts
    ├── package-lock.json
    ├── tsconfig.json                # TypeScript config
    ├── models.json                  # AI model configs
    ├── README.md                    # Main README
    ├── FINAL_AUDIT.md              # System audit
    └── .gitignore                   # Git ignore rules
```

---

## ✅ What's Included

### Core System
- ✅ Complete orchestration pipeline (`conductor/`)
- ✅ LangGraph agent runtime (`engine/`)
- ✅ Figma data extraction & transformation (`context-layer/figma-modules/`)
- ✅ Utility scripts for testing & ingestion
- ✅ All TypeScript configurations
- ✅ Complete documentation

### Key Finding: **figma-modules IS ESSENTIAL**
The `context-layer/figma-modules/` directory is **actively used** by:
- `conductor/planner.ts` - imports `simplifyRawFigmaObject`, `allExtractors`
- `conductor/orchestrator.ts` - imports `simplifyRawFigmaObject`, `allExtractors`
- `conductor/flow-mapper.ts` - imports `SkeletonData` type
- `scripts/ingest-figma.ts` - imports `FigmaService`, extractors, design tokens
- `scripts/test-deduction.ts` - imports `simplifyRawFigmaObject`, `allExtractors`

**It is NOT just MCP API calls** - we have custom data extraction and transformation logic.

---

## 🚫 What's Excluded

### Removed from Branch
- ❌ `output-2026-*/` - Generated application outputs
- ❌ `web/` - Web UI management interface (not needed for core pipeline)
- ❌ `logs/` - Log files (regeneratable)
- ❌ `.claude/` - Claude Code temporary files
- ❌ `.shared-node-modules/` - Shared dependencies (reinstallable)
- ❌ `context-layer/cache/figma-*/` - Cached Figma data (regeneratable)
- ❌ `context-layer/cache/files/` - Cached files
- ❌ `context-layer/cache/nodes/` - Cached nodes

---

## 🚀 How to Use This Branch

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Environment Variables
Create `.env` file:
```env
FIGMA_API_TOKEN=your_token_here
ANTHROPIC_API_KEY=your_key_here
```

### 3. Run the Agent
```bash
# Build from Figma file
npm run build -- --file-key YOUR_FIGMA_FILE_KEY

# Or use the CLI directly
npx tsx conductor/cli.ts --file-key YOUR_FIGMA_FILE_KEY
```

### 4. Test Deduction Logic
```bash
npx tsx scripts/test-deduction.ts
```

---

## 📦 Dependencies

### Production Dependencies
- `@anthropic-ai/sdk` - Claude API client
- `@langchain/anthropic` - LangChain Anthropic integration
- `@langchain/core` - LangChain core
- `@langchain/langgraph` - LangGraph for agent orchestration
- `dotenv` - Environment variable management
- `zod` - Schema validation

### Development Dependencies
- `typescript` - TypeScript compiler
- `tsx` - TypeScript execution
- `@types/node` - Node.js type definitions

---

## 🔄 Workflow

```
1. Figma File → Planner analyzes structure
                    ↓
2. Planner → Creates strategic build plan with flows
                    ↓
3. Orchestrator → Executes flows sequentially
                    ↓
4. For each flow:
   - Deduces component hierarchy
   - Installs required shadcn components
   - Builds components bottom-up
   - Assembles pages
   - Wires routing
                    ↓
5. Output → Complete Vite + React + shadcn/ui application
```

---

## 📝 Recent Fixes Applied

### System Prompt Updates (`engine/agent.ts`)
✅ Fixed framework mismatch (Vite instead of Next.js)
✅ Added critical shadcn component dependency rules
✅ Added filename sanitization rules
✅ Updated to use modern React imports (no unnecessary `import React`)

### Filename Sanitization (`engine/tools.ts`)
✅ Added automatic space removal from filenames
✅ Prevents import errors from filenames with spaces

---

## 🎯 Next Steps for Development

1. **Add post-build validation** - Run `tsc --noEmit` after component generation
2. **Improve error recovery** - Better retry logic for failed frames
3. **Enhanced component deduction** - More accurate component hierarchy analysis
4. **Parallel flow execution** - Speed up builds with independent flows
5. **Custom component templates** - Allow user-defined component patterns

---

## 📌 Important Notes

- This branch is **production-ready** for the core agent pipeline
- All generated outputs go to `output-TIMESTAMP/` directories (excluded from branch)
- Figma data caching happens in `context-layer/cache/` (excluded except config)
- The system uses **LangGraph** for agent orchestration (not simple prompting)
- Component deduction uses **AI analysis** of Figma hierarchy

---

## 🔗 Related Documentation

- [How to Run](docs/how_to_run.md) - Complete usage guide
- [Architecture](docs/definitive_architecture.md) - System architecture
- [Figma Integration](docs/figma_mcp_integration_guide.md) - Figma MCP details

---

**Branch Created**: February 13, 2026
**Last Updated**: February 13, 2026
**Maintainer**: Universal Conductor Team
