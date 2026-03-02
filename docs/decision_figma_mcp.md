# Decision Record: Figma MCP Strategy

## The Choice: Open Source (GLips) vs. Official Cloud

| Feature | Official (Cloud) | Open Source (GLips/Custom) |
| :--- | :--- | :--- |
| **Auth Model** | OAuth (Managed by Figma) | API Key or Custom OAuth |
| **Control** | Black Box (Remote URL) | Full Code Access |
| **Customer Use** | Hard to integrate into *your* SaaS | easy to wrap with your own Auth middleware |
| **Latency** | Medium (Cloud Hop) | Low (Local/Direct) |

### 🔍 Verdict: Use Open Source
For a customer-facing application where you need to manage the "Handshake" yourself (e.g., passing a customer's specific Figma Access Token to the MCP), the **Open Source** route is the only viable option. The Official Cloud MCP is designed for *local developer tools* (like VS Code), not for building independent SaaS platforms.

---

## Integration Plan

### 1. Sourcing the Server
We will clone or fork `GLips/Figma-Context-MCP` into `universal-conductor/context-layer/figma-mcp`.

### 2. Authentication Strategy (The "Pass-Through")
Instead of hardcoding a `FIGMA_API_KEY` in env vars (which only works for *you*), we will modify the MCP server to accept the `apiKey` as a **Tool Argument** or a **Session Header**.

**Desired Tool Signature:**
```typescript
{
  name: "fetch_node",
  args: {
    fileKey: "...",
    nodeId: "...",
    auth_token: "..." // <-- Passed dynamically from the Conductor
  }
}
```

### 3. Implementation Steps
1.  **Clone:** Pull the open-source code.
2.  **Adapt:** Modify the `FigmaClient` class to accept a token per-request rather than at startup.
3.  **Bridge:** Update our `router.ts` to request the token from the user (in `interview.ts`) and pass it to the MCP.
