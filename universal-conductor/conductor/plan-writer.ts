/**
 * Plan Writer (Phase 1.5)
 * 
 * Converts technical internal_plan.json into user-friendly narrative (build_plan.md).
 * Uses a template-based approach for deterministic output, enriched with LLM summaries if needed.
 */

import * as fs from "fs";
import * as path from "path";
import { logger } from "./utils/logger.js";
import type { InternalPlan, Flow } from "./flow-mapper.js";

export class PlanWriter {

    async generate(fileKey: string, plan: InternalPlan, userDescription: string): Promise<string> {
        logger.action("Phase 1.5: Generating Narrative Plan");

        const markdown = this.buildMarkdown(plan, userDescription);

        // Save to artifacts directory (this is what the UI will read)
        this.savePlanArtifact(fileKey, markdown);

        return markdown;
    }

    private buildMarkdown(plan: InternalPlan, userDescription: string): string {
        const timestamp = new Date().toLocaleString();

        let md = `# Build Plan: ${userDescription}\n\n`;
        md += `> Generated on ${timestamp}\n\n`;

        md += `## 🏗️ Execution Strategy\n`;
        md += `We have analyzed your Figma design and identified **${plan.flows.length} distinct flows**. `;
        md += `We will build these iteratively, starting from the foundation and moving to complex features.\n\n`;

        md += `## 🚀 Build Sequence\n\n`;

        // specific icons for flow types
        const icons: Record<string, string> = {
            'auth': '🔐',
            'design': '🎨',
            'nav': '🧭',
            'cart': '🛒',
            'product': '🛍️',
            'profile': '👤',
            'admin': '🛡️',
            'default': '📦'
        };

        plan.flows.sort((a, b) => a.buildPriority - b.buildPriority).forEach(flow => {
            const icon = this.getIconForFlow(flow.id, icons);
            md += `### ${icon} Phase ${flow.buildPriority}: ${flow.name}\n`;

            if (flow.dependencies.length > 0) {
                md += `*Depends on: ${flow.dependencies.map(d => `\`${d}\``).join(', ')}*\n\n`;
            }

            md += `**Goal:** Implement ${flow.provides.join(', ')}.\n\n`;

            md += `**Frames to Build:**\n`;
            flow.frames.forEach(frame => {
                md += `- [ ] **${frame}**\n`;
            });
            md += `\n---\n\n`;
        });

        md += `## 🧩 Reusable Components\n`;
        md += `The following components were detected across multiple frames and will be built as shared components:\n\n`;

        plan.explicitComponents.forEach(comp => {
            md += `- **${comp.name}** (Used in ${comp.usedInFrames} frames)\n`;
        });

        return md;
    }

    private getIconForFlow(id: string, icons: Record<string, string>): string {
        for (const key in icons) {
            if (id.includes(key)) return icons[key];
        }
        return icons['default'];
    }

    private savePlanArtifact(fileKey: string, content: string) {
        const outputDir = path.resolve(process.cwd(), "output");
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const filePath = path.join(outputDir, `build_plan_${fileKey}.md`);
        fs.writeFileSync(filePath, content);
        logger.success(`Narrative plan saved: ${filePath}`);
    }
}
