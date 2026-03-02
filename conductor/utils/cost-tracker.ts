/**
 * Generation Cost Tracker
 *
 * Tracks actual API costs during generation for usage-based billing.
 * Accumulates costs across multiple LLM turns and provides breakdown.
 */

import { calculateCost } from "../../engine/pricing.js";

export interface TurnCost {
    model: string;
    inputTokens: number;
    outputTokens: number;
    cachedTokens: number;
    cost: number;
    timestamp: Date;
}

export interface CostBreakdown {
    turns: TurnCost[];
    totalTokens: number;
    totalCached: number;
    totalApiCost: number;
}

export class GenerationCostTracker {
    private turns: TurnCost[] = [];

    /**
     * Track a single LLM turn's cost
     */
    trackTurn(data: {
        model: string;
        inputTokens: number;
        outputTokens: number;
        cachedTokens: number;
    }): void {
        const costBreakdown = calculateCost(data.model, {
            inputTokens: data.inputTokens,
            outputTokens: data.outputTokens,
            cachedTokens: data.cachedTokens
        });

        this.turns.push({
            model: data.model,
            inputTokens: data.inputTokens,
            outputTokens: data.outputTokens,
            cachedTokens: data.cachedTokens,
            cost: costBreakdown.totalCost,
            timestamp: new Date()
        });
    }

    /**
     * Get total API cost (sum of all turns)
     */
    getTotalApiCost(): number {
        return this.turns.reduce((sum, turn) => sum + turn.cost, 0);
    }

    /**
     * Get detailed breakdown of all turns
     */
    getBreakdown(): CostBreakdown {
        return {
            turns: this.turns,
            totalTokens: this.turns.reduce((sum, t) => sum + t.inputTokens + t.outputTokens, 0),
            totalCached: this.turns.reduce((sum, t) => sum + t.cachedTokens, 0),
            totalApiCost: this.getTotalApiCost()
        };
    }

    /**
     * Get human-readable summary
     */
    getSummary(): string {
        const breakdown = this.getBreakdown();
        const cachingPercent = breakdown.totalCached > 0
            ? ((breakdown.totalCached / (breakdown.totalTokens + breakdown.totalCached)) * 100).toFixed(1)
            : '0';

        return `${this.turns.length} turns | ` +
               `${breakdown.totalTokens.toLocaleString()} tokens | ` +
               `${breakdown.totalCached.toLocaleString()} cached (${cachingPercent}%) | ` +
               `$${breakdown.totalApiCost.toFixed(4)} API cost`;
    }

    /**
     * Reset tracker (for reuse)
     */
    reset(): void {
        this.turns = [];
    }
}
