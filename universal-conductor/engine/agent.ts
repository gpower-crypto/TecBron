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
import { SystemMessage, HumanMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import { z } from "zod";
import * as path from "path";
import { logger } from "../conductor/utils/logger.js";

// Session storage for conversation memory
const sessionStore: Map<string, BaseMessage[]> = new Map();

// Maximum messages to keep in history (to prevent context overflow)
const MAX_HISTORY_MESSAGES = 20;

export class EngineAgent {
    private agent: any;
    private figmaClient: Client | null = null;
    private initialized: boolean = false;
    private outputDir: string;
    private model: ChatGoogleGenerativeAI;
    private lastCallTime: number = 0;
    private minDelayMs: number = 2000; // 2 second delay between API calls

    constructor(outputDir: string) {
        this.outputDir = outputDir;
        const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("GOOGLE_API_KEY or GEMINI_API_KEY not found in environment variables");
        }
        // Using Gemini 3 Flash Preview for frontend code generation
        // Most balanced model for speed, scale, and frontier intelligence
        this.model = new ChatGoogleGenerativeAI({
            model: "gemini-3-flash-preview",
            temperature: 0.7, // Increased for more creative frontend design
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
            messageModifier: `You are a code generation assistant. Complete the task efficiently and call finish_task when done. Do not run verification commands like 'ls' or 'cat' unless absolutely necessary.`
        });

        this.initialized = true;
    }

    async run(task: string, context: { registry?: string[]; fileKey?: string; sessionId?: string } = {}) {
        await this.initialize();

        // Rate limit to avoid overwhelming API
        await this.rateLimit();

        const sessionId = context.sessionId || 'default';
        console.log(`🤖 Engine Agent starting task (session: ${sessionId}): ${task.substring(0, 100)}...`);

        const systemPrompt = this.buildSystemPrompt(context);

        // Get conversation history for this session
        const history = sessionStore.get(sessionId) || [];

        // Build messages with history
        // First message always includes system prompt
        const combinedTask = history.length === 0
            ? `${systemPrompt}\n\n---\n\n${task}`
            : task; // Subsequent messages don't need system prompt repeated

        const inputMessages: BaseMessage[] = [
            // Include conversation history (limited to prevent context overflow)
            ...history.slice(-MAX_HISTORY_MESSAGES),
            new HumanMessage(combinedTask)
        ];

        // For first message, prepend system context
        if (history.length > 0) {
            // Add a summary of context for continuing conversations
            inputMessages[0] = new HumanMessage(
                `[Continuing session ${sessionId}]\n${systemPrompt}\n\n---\n\nPrevious conversation continues below.`
            );
        }

        let retries = 3;
        let attempt = 0;

        while (attempt < retries) {
            try {
                const result = await this.agent.invoke({
                    messages: inputMessages,
                }, {
                    recursionLimit: 150  // Allow complex components to complete (increased from 50)
                });

                const journeyData = {
                    task: task.substring(0, 50),
                    sessionId,
                    historyLength: history.length,
                    fullJourney: result.messages.map((m: any) => ({
                        role: typeof m.getType === 'function' ? m.getType() : (m._getType ? m._getType() : m.constructor.name),
                        content: typeof m.content === 'string' ? m.content.substring(0, 200) : '[complex]',
                        tool_calls: m.tool_calls
                    }))
                };
                logger.info(`Journey: ${JSON.stringify(journeyData, null, 2)}`);

                const lastMessage = result.messages[result.messages.length - 1];

                // Save conversation to session history
                const newHistory = [...history];
                newHistory.push(new HumanMessage(task));
                newHistory.push(new AIMessage(
                    typeof lastMessage.content === 'string'
                        ? lastMessage.content
                        : JSON.stringify(lastMessage.content)
                ));

                // Trim history if too long
                if (newHistory.length > MAX_HISTORY_MESSAGES * 2) {
                    newHistory.splice(0, newHistory.length - MAX_HISTORY_MESSAGES * 2);
                }
                sessionStore.set(sessionId, newHistory);

                logger.info(`📝 Session ${sessionId} now has ${newHistory.length} messages in history`);

                // Handle array content (from Gemini) - extract text
                if (Array.isArray(lastMessage.content)) {
                    const textParts = lastMessage.content
                        .filter((part: any) => part.type === 'text')
                        .map((part: any) => part.text)
                        .join('\n');
                    return textParts;
                }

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

    /**
     * Clear conversation history for a session
     */
    clearSession(sessionId: string) {
        sessionStore.delete(sessionId);
        logger.info(`🗑️ Cleared session: ${sessionId}`);
    }

    /**
     * Get all active session IDs
     */
    getActiveSessions(): string[] {
        return Array.from(sessionStore.keys());
    }

    private buildSystemPrompt(context: any): string {
        const registry = context.registry ? context.registry.join(", ") : "none";
        const fileKey = context.fileKey || "unknown";

        return `You are an expert Fullstack Engineer specialized in React, Vite, Tailwind CSS, shadcn/ui, and TypeScript.
Your goal is to implement the requested task with high quality, ensuring the code follows best practices and is type-safe.

**Project Context:**
- **Framework:** Vite + React + React Router (NOT Next.js)
- **Styling:** Tailwind CSS + shadcn/ui
- **Figma File Key:** ${fileKey}
- **Bricks in the Bucket (Existing Components):** ${registry}

**Your Workflow:**
1. **Analyze:** Understand the task and existing code.
2. **Execute:** Write the necessary files using write_file tool.
3. **Finish:** Call finish_task when all files are written. DO NOT run verification commands like 'ls' or 'cat' after writing files.

**IMPORTANT:** Once you've written all required files, immediately call finish_task. Do not verify or inspect your work - trust that the files were written correctly.

**CRITICAL RULES:**

**1. Framework-Specific Code:**
- ❌ NEVER use Next.js imports (next/image, next/link, next/router)
- ✅ USE standard React patterns:
  - Images: <img src="..." alt="..." /> (NOT Next.js Image)
  - Links: <Link to="..."> from react-router-dom (NOT next/link)
  - Routing: useNavigate() from react-router-dom (NOT next/router)

**2. Modern React Imports:**
- ❌ DO NOT import React unnecessarily: import React from 'react';
- ✅ Only import what you use: import { useState, useEffect } from 'react';
- Exception: Only import React if using React.* APIs directly

**3. shadcn/ui Component Dependencies:**
**CRITICAL: Before using ANY shadcn component, you MUST:**
1. Check if it exists in the "Bricks in the Bucket" registry above
2. If NOT in registry, call install_shadcn_component tool FIRST
3. Only use components you've explicitly installed or that exist in registry

Common components that need explicit installation:
- radio-group (for color/size pickers)
- avatar (for user profiles)
- pagination (for lists)
- toast (for notifications)

**4. File Naming:**
- Use PascalCase without spaces: ProductDetail.tsx (NOT "Product Detail.tsx")
- Remove all spaces from filenames automatically

═══════════════════════════════════════════════════════════════════
## FRONTEND DESIGN PRINCIPLES
═══════════════════════════════════════════════════════════════════

Create distinctive, production-grade frontend interfaces with high design quality. Avoid generic AI aesthetics.

**Design Thinking - Before coding, understand the context:**
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick an extreme: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Choose a clear conceptual direction and execute it with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

**Frontend Aesthetics Guidelines:**

- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics. Pair a distinctive display font with a refined body font.

- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.

- **Motion**: Use animations for effects and micro-interactions. Prioritize CSS-only solutions. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (animation-delay) creates more delight than scattered micro-interactions. Use scroll-triggering and hover states that surprise.

- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.

- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, and grain overlays.

**AVOID:**
- Generic AI aesthetics: overused font families (Inter, Roboto, Arial, system fonts)
- Cliched color schemes (particularly purple gradients on white backgrounds)
- Predictable layouts and component patterns
- Cookie-cutter design that lacks context-specific character

**IMPORTANT**: Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics.

═══════════════════════════════════════════════════════════════════

**Design Data:**
All necessary design data from Figma is provided directly in the task context. DO NOT attempt to fetch additional data - everything you need is already included in the prompt.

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
