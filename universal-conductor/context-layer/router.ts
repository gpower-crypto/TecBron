/**
 * Context Router (Gateway)
 * 
 * Determining the source of truth for the current task.
 * 
 * Strategy:
 * 1. Check if specific flags are passed (--figma, --repo)
 * 2. Analyze the prompt pattern (Link detection vs. Text)
 * 3. Route to the correct "Context Provider"
 */

import { z } from "zod";

// The inputs the Conductor accepts
export const InputSchema = z.object({
    type: z.enum(["FIGMA", "REPO", "TEXT"]),
    payload: z.string(), // URL, Path, or Prose
});

export type InputType = z.infer<typeof InputSchema>;

export function detectInputType(input: string): InputType {
    // 1. Is it a Figma URL?
    if (input.includes("figma.com/file")) {
        return { type: "FIGMA", payload: input };
    }

    // 2. Is it a local path? (Simplified check)
    if (input.startsWith("./") || input.startsWith("/") || input.includes(":\\")) {
        return { type: "REPO", payload: input };
    }

    // 3. Default to Prose
    return { type: "TEXT", payload: input };
}
