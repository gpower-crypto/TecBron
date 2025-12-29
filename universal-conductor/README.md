# Universal Conductor System
## The "Brain, Legs, Eyes" Architecture

This repository implements the [Universal Agentic Architecture](file:///C:/Users/Mohan%20Krishna/.gemini/antigravity/brain/1760621e-b0d9-49f1-a31f-ee956b22009c/universal_agentic_architecture.md).

### 📂 Directory Structure

```
/universal-conductor
  /context-layer      # The Eyes (MCP Servers)
    fs-mcp.ts         # Local File Interaction
    figma-mcp.ts      # Figma Surgical Fetcher
    router.ts         # Input Decision Logic
  /conductor          # The Brain (Orchestrator)
    cli.ts            # Main Entry Point
    interview.ts      # Generates product.md
    planner.ts        # Generates plan.md
  /engine             # The Legs (Execution)
    agent.ts          # LangGraph ReAct Loop
```

### 🚀 Usage

1.  **Setup Phase (Brain):**
    ```bash
    ts-node conductor/cli.ts setup
    # Result: Generates product.md and techstack.md
    ```

2.  **Planning Phase (Brain):**
    ```bash
    ts-node conductor/cli.ts plan
    # Result: Generates plan.md
    ```

3.  **Build Phase (Legs):**
    ```bash
    ts-node conductor/cli.ts build
    # Result: Executes plan.md using LangGraph
    ```
