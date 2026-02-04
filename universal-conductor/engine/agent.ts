/**
 * Engine Agent
 * The "Legs" of the system - a LangGraph ReAct agent that writes and verifies code.
 */

import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { createTools as createProjectTools } from "./tools.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool, StructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import * as path from "path";
import { logger } from "../conductor/utils/logger.js";

export class EngineAgent {
    private agent: any;
    private figmaClient: Client | null = null;
    private initialized: boolean = false;
    private outputDir: string;
    private model: ChatGoogleGenerativeAI;
    private lastCallTime: number = 0;
    private minDelayMs: number = 5000; // 5 second delay between API calls

    constructor(outputDir: string) {
        this.outputDir = outputDir;
        const apiKey = process.env.GOOGLE_API_KEY || "AIzaSyC6DuIr546Gibqfz4XI1Vir5GyvBvtA8_Y";
        if (!apiKey) {
            throw new Error("GOOGLE_API_KEY or GEMINI_API_KEY not found in environment variables");
        }
        this.model = new ChatGoogleGenerativeAI({
            model: "gemini-2.5-flash-lite",
            temperature: 0,
            apiKey: apiKey
        });
    }

    private async rateLimit() {
        const now = Date.now();
        const timeSinceLastCall = now - this.lastCallTime;
        if (timeSinceLastCall < this.minDelayMs) {
            const delay = this.minDelayMs - timeSinceLastCall;
            console.log(`⏱️  Rate limiting: waiting ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        this.lastCallTime = Date.now();
    }

    private async initialize() {
        if (this.initialized) return;

        const projectTools = createProjectTools(this.outputDir);

        // Use a broad type to avoid Zod schema mismatch issues in the array
        const allTools: StructuredTool[] = [...projectTools];

        this.agent = createReactAgent({
            llm: this.model,
            tools: allTools,
        });

        this.initialized = true;
    }

    async run(task: string, context: { registry?: string[]; fileKey?: string } = {}) {
        await this.initialize();

        // Rate limit to avoid overwhelming API
        await this.rateLimit();

        console.log(`🤖 Engine Agent starting task: ${task}`);

        const systemPrompt = this.buildSystemPrompt(context);

        const inputMessages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: task }
        ];

        let retries = 3;
        let attempt = 0;

        while (attempt < retries) {
            try {
                const result = await this.agent.invoke({
                    messages: inputMessages,
                });

                const journeyData = {
                    task: task.substring(0, 50),
                    fullJourney: result.messages.map((m: any) => ({
                        role: typeof m.getType === 'function' ? m.getType() : (m._getType ? m._getType() : m.constructor.name),
                        content: m.content,
                        tool_calls: m.tool_calls
                    }))
                };
                logger.info(`Journey: ${JSON.stringify(journeyData, null, 2)}`);

                const lastMessage = result.messages[result.messages.length - 1];
                return lastMessage.content;
            } catch (error: any) {
                attempt++;
                console.warn(`Engine Agent attempt ${attempt} failed:`, error.message);

                if (attempt >= retries) {
                    console.error("Engine Agent failed after all retries.");
                    throw error;
                }

                // Exponential backoff: 2s, 4s, 8s
                const delay = Math.pow(2, attempt) * 1000;
                console.log(`Waiting ${delay}ms before retry...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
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
        const serverPath = path.resolve(process.cwd(), "context-layer/fs-mcp.ts");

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
            console.warn("⚠️ Figma MCP connection failed. Figma tools will be disabled.");
            console.warn("   The Orchestrator will handle Figma fetching with caching.");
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
