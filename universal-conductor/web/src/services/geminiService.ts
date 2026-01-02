import type { Message } from '../types';

const API_BASE = 'http://localhost:3001/api';

/**
 * Sends chat history and current message to the backend Architect.
 * Passes fileKey and initialPrompt for context-aware questions.
 */
export const sendMessageToArchitect = async (
    history: Message[],
    content: string,
    fileKey?: string,
    initialPrompt?: string
): Promise<string> => {

    // 1. Check for explicit Plan Request (legacy escape hatch)
    if (content.toLowerCase().includes('generate plan') || content.toLowerCase().includes('create plan')) {
        return generatePlan(fileKey, content);
    }

    // 2. Route to Architect Interview Chat
    try {
        const response = await fetch(`${API_BASE}/chat/interview`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                history: history.map(h => ({ role: h.role, content: h.content })),
                message: content,
                fileKey: fileKey, // Pass fileKey so Architect can load skeleton
                initialPrompt: initialPrompt // Pass initial user description
            })
        });

        if (!response.ok) throw new Error('Chat failed');

        const data = await response.json();
        const aiMessage = data.message;

        // 3. Check for Architect's "Ready" signal with Requirements Payload
        if (aiMessage.includes('[READY_TO_PLAN]')) {
            const parts = aiMessage.split('[READY_TO_PLAN]');
            const cleanMsg = parts[0].trim();

            // Extract JSON requirements
            const jsonPart = parts[1] || "";
            let requirements: any = { description: content };

            const jsonMatch = jsonPart.match(/```json\n([\s\S]*?)\n```/);
            if (jsonMatch) {
                try {
                    requirements = JSON.parse(jsonMatch[1]);
                } catch (e) {
                    console.error("Failed to parse requirements", e);
                }
            }

            // Generate final plan
            const planMarkdown = await generatePlan(fileKey, requirements);
            return `${cleanMsg}\n\n${planMarkdown}`;
        }

        return aiMessage;

    } catch (error) {
        console.error("Architect error", error);
        return "I'm having trouble connecting. Please check the backend logs.";
    }
};

async function generatePlan(fileKey: string | undefined, userReq: any): Promise<string> {
    if (!fileKey) return "I cannot generate a plan without a linked design file.";

    const requirementsPayload = typeof userReq === 'string'
        ? { description: userReq }
        : userReq;

    try {
        const response = await fetch(`${API_BASE}/plan/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fileKey,
                userRequirements: requirementsPayload
            })
        });

        if (!response.ok) throw new Error('Plan generation failed');

        const data = await response.json();

        return `${data.plan}

\`\`\`json
{
  "title": "Universal Conductor Plan",
  "description": "Full-stack architecture based on requirements",
  "complexity": "High",
  "flows": [
    { "id": "1", "name": "Authentication", "description": "Secure login" },
    { "id": "2", "name": "Dashboard", "description": "Data visualization" },
    { "id": "3", "name": "Settings", "description": "User preferences" }
  ],
  "techStack": ${JSON.stringify(requirementsPayload.techStack || ["Next.js", "TypeScript", "Tailwind"])},
  "estimatedDuration": "3 hours"
}
\`\`\`
`;
    } catch (error) {
        return "I encountered an error generating the plan. Please try again.";
    }
}
