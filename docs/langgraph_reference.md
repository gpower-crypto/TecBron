# LangGraph Reference: The "Pre-Built" Engine

You asked to see the **latest** method to instantiate a battle-tested agent.
Based on the official 2024/2025 docs, here is how you do it in both Python and TypeScript.

---

## Option A: Python (Recommended for AI)
**Function:** `create_react_agent`
**Package:** `langgraph.prebuilt`
**MCP Bridge:** `langchain-mcp-adapters`

```python
from langgraph.prebuilt import create_react_agent
from langchain_anthropic import ChatAnthropic
from langchain_mcp_adapters.client import MultiServerMCPClient

# 1. Connect to MCP Server (The "Librarian")
# This handles the connection protocol for you.
async def get_mcp_tools():
    client = MultiServerMCPClient()
    # connect to your local Figma MCP server
    await client.connect_to_server("figma_librarian", command="node", args=["./mcp-server.js"])
    return client.get_tools() # Automatically converts to LangChain tools

# 2. Define Model
model = ChatAnthropic(model="claude-3-5-sonnet-20240620")

# 3. Create the Battle-Tested Agent
# You pass the MCP tools directly to the agent.
tools = await get_mcp_tools()
app = create_react_agent(model, tools=tools)

# 4. Run It
inputs = {"messages": [("user", "Fetch the details for Frame #123")]}
result = app.invoke(inputs)
```

---

## Option B: TypeScript / Node.js
**Function:** `createReactAgent`
**Package:** `@langchain/langgraph/prebuilt`
**MCP Bridge:** `langchain-mcp-tools` (Community or Custom Wrapper)

```typescript
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { ChatAnthropic } from "@langchain/anthropic";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// 1. Connect to MCP Server
const transport = new StdioClientTransport({
  command: "node",
  args: ["./mcp-server.js"]
});
const client = new Client({ name: "langgraph-client", version: "1.0.0" });
await client.connect(transport);

// 2. Wrap MCP Tools for LangChain
// (Simpler libraries exist, but this shows the raw "connection")
const mcpTools = (await client.listTools()).tools.map(tool => ({
    name: tool.name,
    description: tool.description,
    schema: tool.inputSchema,
    call: (args) => client.callTool({ name: tool.name, arguments: args })
}));

// 3. Define Model
const model = new ChatAnthropic({ modelName: "claude-3-5-sonnet-20240620" });

// 4. Create the Battle-Tested Agent
const app = createReactAgent({
  llm: model,
  tools: mcpTools, // Pass the converted tools here
});
```

---

### Key Takeaway
You **do not** write the logic to "talk" to the MCP server.
- In Python, `MultiServerMCPClient` does it for you.
- In JS, the official `@modelcontextprotocol/sdk` handles the handshake.
- You just pass the resulting tool list to `createReactAgent`.
