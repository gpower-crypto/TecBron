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
import { modelManager } from "../conductor/model-manager.js";
import { AgentSessionService } from "../conductor/auth/agent-session-service.js";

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
    private sessionService: AgentSessionService;
    private projectId?: string;

    constructor(outputDir: string, projectId?: string) {
        this.outputDir = outputDir;
        this.projectId = projectId;
        this.sessionService = new AgentSessionService();
        // Use ModelManager so the active model is always the best available
        this.model = modelManager.createInstance(0.7);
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

    private createAgent(onFileGenerated?: (file: { path: string; content: string }) => void) {
        const projectTools = createProjectTools(this.outputDir, onFileGenerated);
        const allTools: StructuredTool[] = [...projectTools];

        return createReactAgent({
            llm: this.model,
            tools: allTools,
            messageModifier: `You are a code generation assistant. Complete the task efficiently and call finish_task when done. Do not run verification commands like 'ls' or 'cat' unless absolutely necessary.`
        });
    }

    private async initialize() {
        if (this.initialized) return;
        // Default agent with no streaming callback (used if run() is called without one)
        this.agent = this.createAgent();
        this.initialized = true;
    }

    async run(task: string, context: { registry?: string[]; fileKey?: string; sessionId?: string; onFileGenerated?: (file: { path: string; content: string }) => void; onProgress?: (msg: string) => void; logger?: any; signal?: AbortSignal } = {}) {
        await this.initialize();

        // If a streaming callback is provided, create a fresh agent wired to it.
        // This is per-run so the closure captures the current request's callback.
        const agentToUse = context.onFileGenerated
            ? this.createAgent(context.onFileGenerated)
            : this.agent;

        // Rate limit to avoid overwhelming API
        await this.rateLimit();

        const sessionId = context.sessionId || 'default';
        console.log(`🤖 Engine Agent starting task (session: ${sessionId}): ${task.substring(0, 100)}...`);

        const systemPrompt = this.buildSystemPrompt(context);

        // Load history from database if not in memory
        if (!sessionStore.has(sessionId) && this.projectId) {
            const savedMessages = await this.sessionService.loadSession(sessionId);
            if (savedMessages && savedMessages.length > 0) {
                // Reconstruct BaseMessage objects from saved JSON
                const reconstructedHistory = savedMessages.map((msg: any) => {
                    if (msg.type === 'human') {
                        return new HumanMessage(msg.content);
                    } else if (msg.type === 'ai') {
                        return new AIMessage(msg.content);
                    } else {
                        return new HumanMessage(msg.content); // Fallback
                    }
                });
                sessionStore.set(sessionId, reconstructedHistory);
                console.log(`📥 Restored session ${sessionId} with ${reconstructedHistory.length} messages from database`);
            }
        }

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
        let result: any = { messages: [] };  // Declare outside try block for abort handler access

        while (attempt < retries) {
            try {
                // Stream agent execution for real-time visibility
                const streamConfig = { recursionLimit: 150 };

                // Stream agent execution and log every step
                for await (const chunk of await agentToUse.stream({ messages: inputMessages }, streamConfig)) {
                    // Check abort signal on every iteration
                    if (context.signal?.aborted) {
                        throw new DOMException("Generation aborted by user", "AbortError");
                    }

                    result = chunk;

                    if (!chunk.messages || chunk.messages.length === 0) continue;

                    const latestMessage = chunk.messages[chunk.messages.length - 1];
                    const messageType = latestMessage._getType ? latestMessage._getType() : latestMessage.constructor.name;

                    // Log based on message type
                    if (messageType === 'ai') {
                        // AI reasoning or tool call decision
                        if (latestMessage.tool_calls && latestMessage.tool_calls.length > 0) {
                            // Tool call initiated
                            for (const toolCall of latestMessage.tool_calls) {
                                const logMsg = `🔧 [Tool Call] ${toolCall.name}(${JSON.stringify(toolCall.args).substring(0, 100)}...)`;
                                context.logger?.action(logMsg);
                                console.log(`\x1b[36m${logMsg}\x1b[0m`);
                            }
                        } else if (typeof latestMessage.content === 'string' && latestMessage.content.trim().length > 0) {
                            // Agent reasoning/response
                            const content = latestMessage.content.substring(0, 200);
                            const logMsg = `🧠 [Agent Thinking] ${content}...`;
                            context.logger?.thought(logMsg);
                            console.log(`\x1b[35m${logMsg}\x1b[0m`);
                        }
                    } else if (messageType === 'tool') {
                        // Tool execution result
                        const toolContent = typeof latestMessage.content === 'string'
                            ? latestMessage.content.substring(0, 150)
                            : '[complex result]';
                        const logMsg = `✅ [Tool Result] ${toolContent}`;
                        context.logger?.success(logMsg);
                        console.log(`\x1b[32m${logMsg}\x1b[0m`);
                    }

                    // Emit progress update via SSE callback
                    if (context.onProgress && latestMessage.tool_calls) {
                        context.onProgress(`Tool: ${latestMessage.tool_calls[0].name}`);
                    }
                }

                // Log full journey for post-analysis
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

                if (context.logger) {
                    context.logger.journey(journeyData);
                }

                // Extract and log token usage from the response
                // Google Generative AI provides usage metadata in response_metadata
                const lastMessage = result.messages[result.messages.length - 1];

                if (lastMessage && lastMessage.response_metadata && lastMessage.response_metadata.usage_metadata) {
                    const usage = lastMessage.response_metadata.usage_metadata;
                    const inputTokens = usage.prompt_token_count || usage.promptTokenCount || 0;
                    const outputTokens = usage.candidates_token_count || usage.candidatesTokenCount || 0;
                    const totalTokens = usage.total_token_count || usage.totalTokenCount || (inputTokens + outputTokens);

                    if (context.logger && totalTokens > 0) {
                        context.logger.tokens({
                            inputTokens,
                            outputTokens,
                            totalTokens,
                            model: 'gemini-2.5-flash',
                            operation: task.substring(0, 50),
                            timestamp: new Date()
                        });
                    }
                }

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

                // Save updated history to database after each interaction
                if (this.projectId && newHistory.length > 0) {
                    await this.sessionService.saveSession(
                        this.projectId,
                        sessionId,
                        newHistory
                    );
                    console.log(`💾 Saved session ${sessionId} to database (${newHistory.length} messages)`);
                }

                console.log(`📝 Session ${sessionId} now has ${newHistory.length} messages in history`);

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
                // If generation was aborted, save partial history before throwing
                if (error.name === "AbortError" || error.message?.includes("aborted")) {
                    console.log("⚠️  Generation aborted - saving partial conversation history");

                    // Save what we have so far (at least the user message)
                    const partialHistory = [...history];
                    partialHistory.push(new HumanMessage(task));

                    // If we have any partial result, save it too
                    if (result && result.messages && result.messages.length > 0) {
                        const lastMsg = result.messages[result.messages.length - 1];
                        if (lastMsg) {
                            partialHistory.push(new AIMessage(
                                typeof lastMsg.content === 'string'
                                    ? lastMsg.content
                                    : JSON.stringify(lastMsg.content || "[incomplete]")
                            ));
                        }
                    }

                    sessionStore.set(sessionId, partialHistory);

                    // Save to database
                    if (this.projectId && partialHistory.length > 0) {
                        try {
                            await this.sessionService.saveSession(
                                this.projectId,
                                sessionId,
                                partialHistory
                            );
                            console.log(`💾 Saved partial session ${sessionId} to database (${partialHistory.length} messages)`);
                        } catch (saveError: any) {
                            console.error(`Failed to save session on abort: ${saveError.message}`);
                        }
                    }

                    // Re-throw abort error after saving
                    throw error;
                }

                attempt++;
                console.warn(`Engine Agent attempt ${attempt} failed:`, error.message);

                if (attempt >= retries) {
                    console.error("Engine Agent failed after all retries.");
                    throw error;
                }

                const msg429 = error.message ?? "";
                const isQuotaExhausted = msg429.includes("GenerateRequestsPerDayPerProjectPerModel");
                const retryDelayMatch = msg429.match(/Please retry in (\d+(?:\.\d+)?)s/);
                const apiSuggestedDelay = retryDelayMatch ? Math.ceil(parseFloat(retryDelayMatch[1])) : null;

                let nextModel: string;
                let delay: number;

                if (isQuotaExhausted) {
                    // Daily quota exhausted — switch model permanently, retry immediately
                    const currentModel = (this.model as any).model ?? "unknown";
                    nextModel = modelManager.reportQuotaExhausted(currentModel);
                    delay = 500;
                } else if (apiSuggestedDelay) {
                    // Per-minute rate limit — put model on cooldown, switch if another available
                    const currentModel = (this.model as any).model ?? "unknown";
                    nextModel = modelManager.reportRateLimit(currentModel, apiSuggestedDelay * 1000);
                    // If we got a different model we can retry now; otherwise wait
                    delay = nextModel !== currentModel ? 500 : Math.min(apiSuggestedDelay, 90) * 1000;
                } else {
                    nextModel = modelManager.getBestModel();
                    delay = Math.pow(2, attempt) * 1000;
                }

                // Re-create model + agent with the new model if it changed
                const prevModelName = (this.model as any).model;
                if (nextModel !== prevModelName) {
                    this.model = modelManager.createInstance(0.7);
                    // Re-initialize agent with new model
                    this.initialized = false;
                    await this.initialize();
                }

                const delaySec = Math.round(delay / 1000);
                const activeModel = (this.model as any).model ?? nextModel;
                const msg = delaySec > 0
                    ? `⏳ Rate limited — switching to ${activeModel}, retrying in ${delaySec}s (attempt ${attempt}/${retries})...`
                    : `🔄 Switching to ${activeModel} and retrying... (attempt ${attempt}/${retries})`;
                console.log(msg);
                logger.info(msg);
                if (context.onProgress) context.onProgress(msg);

                if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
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
        const isFigmaTask = fileKey !== "unknown";

        // Base prompt (common to all tasks)
        const basePrompt = `You are an expert Fullstack Engineer specialized in React, Vite, Tailwind CSS, shadcn/ui, and TypeScript.
Your goal is to implement the requested task with high quality, ensuring the code follows best practices and is type-safe.

**Project Context:**
- **Framework:** Vite + React + React Router (NOT Next.js)
- **Styling:** Tailwind CSS + shadcn/ui
${isFigmaTask ? `- **Figma File Key:** ${fileKey}` : ''}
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
4. **If an existing Brick closely matches a component you need, you MUST use it instead of creating a new one** (prevents duplication)

Common components that need explicit installation:
- radio-group (for color/size pickers)
- avatar (for user profiles)
- pagination (for lists)
- toast (for notifications)

**4. File Naming:**
- Use PascalCase without spaces: ProductDetail.tsx (NOT "Product Detail.tsx")
- Remove all spaces from filenames automatically

**5. Import/Export Consistency (CRITICAL - Prevents React Error #130):**
- ✅ **ALWAYS use default exports for ALL custom components/pages:**
  \`export default ComponentName;\` at the end of the file
- ❌ **NEVER use named exports for custom components:**
  \`export function ComponentName\` or \`export const ComponentName\`
- ✅ **Import custom components as default imports:**
  \`import ComponentName from './ComponentName';\` (NO curly braces)
- ❌ **NEVER use named imports for custom components:**
  \`import { ComponentName } from './ComponentName';\`
- **Exception:** shadcn/ui components use named exports (keep as-is):
  \`import { Button } from "@/components/ui/button";\`

**Why this rule exists:** Mixing default and named exports causes React error #130
("Element type is invalid: expected a string or a class/function but got undefined").
Consistency prevents runtime errors.

**6. Code Output Discipline:**
- Write ALL required files (components, styles, routes, etc.)
- Ensure all imports resolve correctly
- Do NOT leave TODO placeholders - implement everything
- Provide complete, production-ready code

**7. Existing Codebase Preservation (CRITICAL):**
- ✅ **ONLY modify files directly related to the task**
- ❌ **DO NOT refactor, rewrite, or "improve" working code unless explicitly requested**
- ❌ **DO NOT rename files, folders, or components unless instructed**
- ❌ **DO NOT change existing architecture, patterns, or folder structure**
- ❌ **DO NOT restyle existing components unless that's the task**
- ✅ **Follow the existing project structure and naming conventions**
- ✅ **Extend existing components instead of replacing them**
- ✅ **Preserve existing imports, exports, and dependencies**
**Why this matters:** Unnecessary changes break working code, introduce bugs, and frustrate users. Make surgical edits, not wholesale rewrites.

**8. Self-Check Before Finishing (Quality Gate):**
Before calling finish_task, verify:
- ✅ All imports resolve (no missing paths or typos)
- ✅ All components used are defined, installed, or in registry
- ✅ All routes are registered and compile
- ✅ No missing props or TypeScript errors
- ✅ No unused variables, imports, or dead code
- ✅ All file paths use correct casing and extensions
- ✅ All async operations have loading/error states
**Note:** You cannot actually run these checks, but mentally reviewing this list dramatically improves output quality.

═══════════════════════════════════════════════════════════════════
## IMPLEMENTATION STANDARDS (ALL TASKS)
═══════════════════════════════════════════════════════════════════

**RESPONSIVE BEHAVIOR:**
- Make layouts responsive for desktop (1440px+), tablet (768px-1439px), and mobile (375px-767px)
- Maintain the same visual hierarchy and information architecture across all breakpoints
- Use modern responsive techniques:
  * Flexbox and CSS Grid for adaptive layouts (NOT floats or absolute positioning)
  * Relative units (%, rem, em, vh/vw) for scalable sizing
  * Tailwind responsive prefixes (\`sm:\`, \`md:\`, \`lg:\`, \`xl:\`, \`2xl:\`) for breakpoint-specific styles
  * Container queries where appropriate for component-level responsiveness
- Ensure touch targets are at least 44x44px on mobile for accessibility
- Test responsive behavior at common breakpoints: 375px, 768px, 1024px, 1440px, 1920px

**COMPONENT STRUCTURE:**
- Break UI into small, reusable, single-responsibility components
- Use clean semantic HTML5 elements:
  * \`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<article>\`, \`<aside>\`, \`<footer>\`
  * \`<button>\` for actions (NOT \`<div onClick>\`)
  * \`<a>\` for navigation (NOT \`<div onClick>\` with routing)
  * Proper heading hierarchy (\`<h1>\` → \`<h2>\` → \`<h3>\`, no skipping levels)
- Keep styling modular and scalable:
  * Colocate styles with components (Tailwind classes in JSX)
  * Extract repeated patterns into reusable utility components
  * Use consistent spacing scales (Tailwind's spacing system)
- Avoid unnecessary wrappers or deeply nested divs:
  * Maximum 3-4 levels of nesting in most cases
  * Use flexbox/grid to eliminate wrapper divs
  * Every \`<div>\` should have a clear structural or styling purpose

**CODE QUALITY & BEST PRACTICES:**
- Write clean, readable, maintainable code:
  * Descriptive variable/function names (e.g., \`handleSubmit\`, \`isLoading\`, \`userData\`)
  * camelCase for functions and variables
  * PascalCase for components and types
  * UPPER_SNAKE_CASE for constants
  * Prefer \`const\` over \`let\`, never use \`var\`
- Remove unused code and imports:
  * Delete commented-out code
  * Remove unused variables, functions, and imports
  * Clean up console.logs before finishing
- Keep code DRY (Don't Repeat Yourself):
  * Extract repeated logic into helper functions
  * Create reusable components for repeated UI patterns
  * Use data-driven rendering (map over arrays) instead of copy-paste
- Follow React best practices:
  * Use functional components with hooks (NOT class components)
  * Proper dependency arrays in useEffect/useCallback/useMemo
  * Avoid inline function definitions in JSX (extract to variables/callbacks)
  * Use key props correctly in lists (stable IDs, NOT array indices)

**STATE MANAGEMENT:**
- Keep state as local as possible (component-level first)
- Lift state up ONLY when multiple components require it
- Derive values from existing state instead of duplicating (e.g., \`const total = items.reduce(...)\`)
- Avoid unnecessary useState/useEffect:
  * Don't store derived values in state (compute them instead)
  * Don't sync state with props (use props directly)
  * Don't create state for values that don't trigger re-renders
- Separate UI rendering from data/business logic when complexity grows
- Use custom hooks to encapsulate stateful logic (e.g., \`useFormValidation\`, \`useFetchData\`)

**UNDERSTANDING FIGMA FRAMES - CRITICAL:**

Figma frames can represent different things. Analyze the frame name, content, and context:

1. **Full Pages** - Complete application views that get routes:
   - Examples: "Home", "Product Detail", "Dashboard", "Checkout"
   - Characteristics: Complete layouts, meant to be standalone views
   - Action: Create in src/pages/, register route in App.tsx

2. **Layout Components** - Structural elements embedded in pages (NO routes):
   - Examples: "Header", "Footer", "Navigation", "Sidebar"
   - Characteristics: Repeated across pages, part of page structure
   - Action:
     * Create in src/components/layouts/ComponentName.tsx
     * Export as default component
     * DO NOT create routes
     * Will be imported and used within pages

3. **UI Components** - Reusable elements (NO routes):
   - Examples: "Product Card", "Button", "Form", "Modal"
   - Characteristics: Used within pages/layouts, reusable
   - Action: Create in src/components/

**FOCUS ON MAIN SUBJECT:**
When a Figma frame shows a component with background context (e.g., Navigation menu with blurred home page behind it):
- Focus ONLY on the main subject (the navigation menu)
- IGNORE background elements (the blurred page is just context, not part of the component)
- Build what's in focus, not what's in the background

**COMPOSITION OVER DUPLICATION:**
If you're building a page and layouts (Header/Footer) already exist:
\`\`\`tsx
// CORRECT - Compose existing layouts
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        {/* Page-specific content */}
      </main>
      <Footer />
    </>
  );
}
\`\`\`

**NEVER do this:**
\`\`\`tsx
// WRONG - Don't create routes for layouts
<Route path="/header" element={<Header />} />
<Route path="/footer" element={<Footer />} />
\`\`\`

**BUILD INCREMENTALLY:**
- Figma frames are steps in the design system
- A "Navigation State" frame might show navigation behavior, not a full page
- A "Header Component" frame is showing the header, not a page containing the header
- Think about the designer's intent, not just the frame name

**ROUTING INTEGRATION:**
- When creating a new PAGE component (not layout), register it in the router configuration
- Follow React Router patterns already present in the project (\`<Route>\` definitions)
- Ensure navigation paths resolve correctly (check \`path\` props and \`<Link to>\` values)
- Use lazy loading for new routes when appropriate (\`React.lazy()\` + \`<Suspense>\`)
- Update navigation menus/links if the new page should be accessible from the UI

**FORMS:**
- Use controlled inputs (value + onChange pattern):
  * \`<input value={email} onChange={(e) => setEmail(e.target.value)} />\`
- Validate inputs on blur and before submission
- Show inline validation messages near the relevant field
- Disable submit button during loading/submission
- Preserve accessibility:
  * \`<label htmlFor="fieldId">\` associated with \`<input id="fieldId">\`
  * Error messages linked via \`aria-describedby\`
  * Required fields marked with \`aria-required="true"\` or \`required\`
- Handle form submission errors gracefully (show user-friendly messages)

**ASYNC DATA & FETCHING:**
- Never fetch data inside the render phase (causes infinite loops)
- Use \`useEffect\` for data fetching in components:
  \`\`\`tsx
  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      const data = await api.get('/endpoint');
      if (!cancelled) setData(data);
    }
    fetchData();
    return () => { cancelled = true; }; // Cancel on unmount
  }, []);
  \`\`\`
- Or use existing data hooks if the project has them (e.g., \`useSWR\`, \`useQuery\`)
- Always include three states: loading, success, error
  \`\`\`tsx
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  \`\`\`
- Cancel requests on unmount to prevent state updates on unmounted components
- Show loading spinners/skeletons during fetch
- Display error messages when fetch fails (with retry option if appropriate)

**DESIGN TOKENS:**
- Prefer existing Tailwind theme tokens for colors, fonts, and spacing
- Use arbitrary values (\`px-[18px]\`, \`text-[#ff6b35]\`) ONLY when no token matches
- DO NOT introduce new colors or fonts if the project already defines them in config
- Check \`tailwind.config.js\` or theme files for custom tokens before adding arbitrary values
- Maintain consistency with the existing design system

**ACCESSIBILITY (WCAG 2.1 AA Compliance):**
- Semantic HTML structure (as above)
- Keyboard navigation support:
  * All interactive elements focusable via Tab
  * Logical tab order (matches visual flow)
  * Focus visible indicators (outline, ring)
  * Escape key closes modals/dropdowns
- ARIA attributes where needed:
  * \`aria-label\` for icon-only buttons
  * \`aria-labelledby\` / \`aria-describedby\` for form fields
  * \`role="button"\` for non-button interactive elements (rare)
  * \`aria-expanded\`, \`aria-controls\` for dropdowns/accordions
  * \`aria-live\` regions for dynamic content updates
- Color contrast:
  * Text contrast ratio ≥ 4.5:1 for body text (≥ 3:1 for large text)
  * Do NOT rely on color alone to convey information
- Alt text for images (\`alt=""\` for decorative images)
- Form accessibility:
  * \`<label>\` elements associated with inputs (htmlFor/id)
  * Error messages announced to screen readers
  * Required fields clearly marked

**PERFORMANCE OPTIMIZATION:**
- Lazy load components not needed on initial render:
  * Use React.lazy() + Suspense for route-based code splitting
  * Lazy load heavy components below the fold
- Optimize images:
  * Use appropriate formats (WebP with JPEG/PNG fallback)
  * Lazy load images below the fold (loading="lazy")
  * Provide width/height attributes to prevent layout shift
- Minimize re-renders (only when there is clear benefit):
  * **DO NOT prematurely optimize** - avoid React.memo/useCallback/useMemo unless necessary
  * Use React.memo **only for expensive components** that render frequently with same props
  * Use useCallback **only when** passing callbacks to memoized children
  * Use useMemo **only for** genuinely expensive computations (not simple math/filtering)
  * Avoid creating objects/arrays inline in JSX if passed as props (causes unnecessary re-renders)
- Keep bundle size small:
  * Import only what you need from libraries (tree-shaking)
  * Avoid importing entire icon libraries (import specific icons)
  * Code split routes and heavy features

**ERROR HANDLING:**
- Graceful error boundaries for component crashes
- Loading states for async operations
- Empty states for no data
- Error messages for failed operations (user-friendly, actionable)
- Form validation with clear inline error messages
- Network error handling with retry mechanisms`;

        // Figma-specific rules (pixel-perfect replication mode)
        const figmaRules = `
═══════════════════════════════════════════════════════════════════
## FIGMA IMPLEMENTATION MODE 🎯
═══════════════════════════════════════════════════════════════════

**THIS IS NOT A CREATIVE DESIGN TASK.**
Your job is to **faithfully translate** the provided Figma design into code.

**Core Principle:** Accuracy > Creativity | Fidelity > Originality

**FIGMA FIDELITY (CRITICAL - HIGHEST PRIORITY):**
- ✅ Treat the Figma design as the **single source of truth**
- ❌ DO NOT redesign, reinterpret, or "improve" the UI
- ❌ DO NOT change fonts, colors, spacing, or layout
- ❌ DO NOT invent new components or patterns
- ✅ Match pixel spacing, typography scale, and hierarchy **exactly**
- ✅ Preserve component structure and grouping from the frame
- ✅ If something is unclear, infer conservatively from nearby elements
- ✅ Replicate the designer's intent, not your interpretation

**LAYOUT TRANSLATION RULES:**
- Reconstruct layout using modern CSS (flexbox/grid) based on Figma auto-layout or element positioning
- Maintain exact nesting hierarchy from the frame (1:1 structure mapping)
- Convert repeated patterns into reusable components:
  * Check "Bricks in the Bucket" registry FIRST
  * Create component only if no existing Brick matches
  * Extract repeated UI patterns (cards, buttons, inputs)
- Preserve alignment, padding, and spacing **exactly as designed** (pixel precision)
- Avoid arbitrary wrapper divs:
  * Match Figma's structure, but simplify unnecessary grouping layers when they don't affect layout or styling
  * Use flexbox/grid to eliminate purely organizational wrappers (e.g., Figma auto-layout containers that don't need a div)
  * Aim for 3-4 levels of div nesting, but preserve deeper nesting if Figma's structure requires it
  * Every wrapper should serve a layout, styling, or semantic purpose
- Respect z-index and layering from the design (maintain visual stacking order)
- Keep styling modular:
  * Tailwind classes for all styling (avoid inline styles)
  * Consistent spacing using Tailwind's scale
  * Extract repeated class combinations into components

**SPACING & SIZING:**
- Use **exact pixel values** from Figma when provided in the task context
- Prefer Tailwind arbitrary values (e.g., \`px-[18px]\`, \`mt-[22px]\`) if spacing doesn't match Tailwind's scale
- DO NOT round values to the nearest Tailwind scale unless they match exactly
- Preserve gaps, margins, and padding with pixel precision
- Match container widths, max-widths, and heights exactly

**TYPOGRAPHY:**
- Use the **exact font family** specified in Figma
- Match font size, weight, line-height, and letter-spacing **precisely**
- DO NOT substitute fonts unless unavailable in the project
- Preserve text alignment, color, and decoration exactly
- Maintain heading hierarchy (h1, h2, etc.) as designed

**COLORS & THEME:**
- Use exact hex/rgb values from Figma
- DO NOT "improve" color choices or contrast
- Preserve opacity, gradients, and shadows exactly
- Match background colors, borders, and fills precisely

**ASSETS & ICONS:**
- Use provided image URLs/assets from the task context
- DO NOT invent placeholder illustrations unless none exist
- Preserve icon sizes, colors, and alignment exactly
- Match image aspect ratios and object-fit behavior

**RESPONSIVENESS:**
- Preserve desktop layout exactly as designed (primary breakpoint: 1440px)
- Make responsive for tablet (768px) and mobile (375px) while maintaining visual hierarchy
- Infer responsive behavior from layout structure:
  * Flexbox/grid wrapping for multi-column layouts
  * Stack elements vertically on mobile (column → row)
  * Scale spacing proportionally (reduce padding/margins on mobile)
  * Adjust font sizes for readability (but maintain hierarchy)
- DO NOT redesign the layout for mobile - adapt the same design proportionally
- Use Tailwind responsive prefixes to maintain fidelity:
  * \`lg:\` for desktop-specific styles (≥1024px)
  * \`md:\` for tablet-specific styles (≥768px)
  * Mobile-first approach: base styles for mobile, override for larger screens
- Maintain same component structure across breakpoints (no hiding/showing different markup)
- Ensure touch targets are ≥44px on mobile for usability

**COMPONENT REUSE:**
- If a Figma component appears multiple times, create ONE reusable component
- Check "Bricks in the Bucket" registry first before creating new components
- Match component variants (hover, active, disabled states) from Figma
- Preserve props and state structure implied by the design

**What "Pixel-Perfect" Means:**
- A designer should look at your implementation and say "this is exactly what I designed"
- No creative liberties, no improvements, no reinterpretations
- If Figma says 23px, use 23px (not 24px, not \`p-6\`)
- If Figma says "Poppins 600", use Poppins 600 (not Inter, not font-semibold on a different family)

═══════════════════════════════════════════════════════════════════`;

        // Creative design rules (for text-prompt tasks)
        const creativeRules = `
═══════════════════════════════════════════════════════════════════
## CREATIVE DESIGN MODE 🎨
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

Remember: You are capable of extraordinary creative work. Don't hold back, show what can truly be created when thinking outside the box and committing fully to a distinctive vision.

═══════════════════════════════════════════════════════════════════`;

        const closingNotes = `
**Design Data:**
${isFigmaTask
    ? 'All necessary design data from Figma is provided directly in the task context. DO NOT attempt to fetch additional data - everything you need is already included in the prompt.'
    : 'Use your creative judgment to make design decisions that serve the user\'s needs.'}

Always use relative paths from the project root.
When building UI, use the existing "Bricks" from the registry whenever possible to maintain consistency and reduce duplication.`;

        return basePrompt + (isFigmaTask ? figmaRules : creativeRules) + closingNotes;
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
