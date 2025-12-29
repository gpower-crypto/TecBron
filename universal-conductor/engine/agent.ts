/**
 * Engine Agent
 * The "Legs" of the system - a LangGraph ReAct agent that writes and verifies code.
 */

import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { ChatAnthropic } from "@langchain/anthropic";
import { createTools as createProjectTools } from "./tools.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { tool, StructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import * as path from "path";

export class EngineAgent {
    private agent: any;
    private figmaClient: Client | null = null;
    private initialized: boolean = false;
    private outputDir: string;
    private model: ChatAnthropic;

    constructor(outputDir: string) {
        this.outputDir = outputDir;
        this.model = new ChatAnthropic({
            modelName: "claude-3-5-sonnet-20240620",
            temperature: 0
        });
    }

    private async initialize() {
        if (this.initialized) return;

        const projectTools = createProjectTools(this.outputDir);
        const figmaTools = await this.getFigmaTools();

        // Use a broad type to avoid Zod schema mismatch issues in the array
        const allTools: StructuredTool[] = [...projectTools, ...figmaTools];

        this.agent = createReactAgent({
            llm: this.model,
            tools: allTools,
        });

        this.initialized = true;
    }

    async run(task: string, context: { registry?: string[]; fileKey?: string } = {}) {
        await this.initialize();

        console.log(`🤖 Engine Agent starting task: ${task}`);

        const systemPrompt = this.buildSystemPrompt(context);

        const inputMessages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: task }
        ];

        try {
            const result = await this.agent.invoke({
                messages: inputMessages,
            });

            const lastMessage = result.messages[result.messages.length - 1];
            return lastMessage.content;
        } catch (error) {
            console.error("Engine Agent Error:", error);
            throw error;
        }
    }

    private buildSystemPrompt(context: any): string {
        const registry = context.registry ? context.registry.join(", ") : "none";
        const fileKey = context.fileKey || "unknown";

        return `You are an expert Fullstack Engineer specialized in Next.js, Tailwind CSS, shadcn/ui, and Drizzle ORM.
Your goal is to implement the requested task with high quality, ensuring the code follows best practices and is type-safe.

**Project Context:**
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS + shadcn/ui
- **Database:** Drizzle ORM
- **Figma File Key:** ${fileKey}
- **Bricks in the Bucket (Existing Components):** ${registry}

**Your Workflow:**
1. **Analyze:** Understand the task and existing code.
2. **Execute:** Write the necessary files.
3. **Verify:** Run type-checks or build commands if necessary.
4. **Reflect:** If errors occur, fix them iteratively.

**Figma Access:**
You have tools to fetch design data. Always use the provided File Key (${fileKey}) when calling figma tools. 
If a task mentions a Node ID, use figma_fetch_node with the fileKey and nodeId.

Always use relative paths from the project root.
When building UI, use the existing "Bricks" from the registry whenever possible to maintain consistency and reduce duplication.`;
    }

    private async getFigmaTools(): Promise<StructuredTool[]> {
        const apiKey = process.env.FIGMA_API_KEY;
        if (!apiKey) {
            console.warn("⚠️ FIGMA_API_KEY not found. Figma tools will be disabled.");
            return [];
        }

        // Bridge Phase 1 MCP tools to LangChain tools
        const serverPath = path.resolve(process.cwd(), "context-layer/figma-mcp.ts");

        const transport = new StdioClientTransport({
            command: "npx",
            args: ["tsx", serverPath]
        });

        this.figmaClient = new Client(
            { name: "engine-agent", version: "1.0.0" },
            { capabilities: {} }
        );

        try {
            await this.figmaClient.connect(transport);
            const mcpTools = await this.figmaClient.listTools();

            return mcpTools.tools.map(toolDef => {
                return tool(
                    async (args: any) => {
                        const result = await this.figmaClient!.callTool({
                            name: toolDef.name,
                            arguments: { ...args, authToken: apiKey }
                        });
                        // @ts-ignore
                        return result.content[0].text;
                    },
                    {
                        name: `figma_${toolDef.name}`,
                        description: toolDef.description,
                        schema: z.any(),
                    }
                );
            });
        } catch (error) {
            console.error("Failed to connect to Figma MCP:", error);
            return [];
        }
    }

    async close() {
        if (this.figmaClient) {
            await this.figmaClient.close();
            this.figmaClient = null;
        }
    }
}
