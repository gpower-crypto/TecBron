/**
 * Token Usage Tracker
 *
 * Tracks token usage across LLM calls for cost analysis and optimization.
 * Integrates with Logger to persist token data to database.
 */

export interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    cachedTokens?: number;  // For prompt caching
    model?: string;
    operation?: string;
    timestamp: Date;
    turn?: number;  // For per-turn tracking in ReAct loops
}

export class TokenTracker {
    private sessionTokens: TokenUsage[] = [];
    private totalInput = 0;
    private totalOutput = 0;
    private totalTokens = 0;
    private totalCached = 0;

    /**
     * Record a single LLM call's token usage
     */
    track(usage: TokenUsage) {
        this.sessionTokens.push(usage);
        this.totalInput += usage.inputTokens;
        this.totalOutput += usage.outputTokens;
        this.totalTokens += usage.totalTokens;
        this.totalCached += usage.cachedTokens || 0;
    }

    /**
     * Get session totals
     */
    getSessionTotals(): { input: number; output: number; total: number; cached: number; calls: number } {
        return {
            input: this.totalInput,
            output: this.totalOutput,
            total: this.totalTokens,
            cached: this.totalCached,
            calls: this.sessionTokens.length
        };
    }

    /**
     * Get all token usage records
     */
    getAllUsage(): TokenUsage[] {
        return this.sessionTokens;
    }

    /**
     * Get breakdown by operation
     */
    getBreakdownByOperation(): Record<string, { input: number; output: number; total: number; calls: number }> {
        const breakdown: Record<string, { input: number; output: number; total: number; calls: number }> = {};

        for (const usage of this.sessionTokens) {
            const op = usage.operation || 'unknown';
            if (!breakdown[op]) {
                breakdown[op] = { input: 0, output: 0, total: 0, calls: 0 };
            }
            breakdown[op].input += usage.inputTokens;
            breakdown[op].output += usage.outputTokens;
            breakdown[op].total += usage.totalTokens;
            breakdown[op].calls++;
        }

        return breakdown;
    }

    /**
     * Format session summary for logging
     */
    formatSummary(): string {
        const totals = this.getSessionTotals();
        const breakdown = this.getBreakdownByOperation();

        let summary = `\n📊 Token Usage Summary:\n`;
        summary += `   Total Calls: ${totals.calls}\n`;
        summary += `   Input Tokens: ${totals.input.toLocaleString()}\n`;
        summary += `   Output Tokens: ${totals.output.toLocaleString()}\n`;
        summary += `   Total Tokens: ${totals.total.toLocaleString()}\n`;

        if (totals.cached > 0) {
            const cachingEfficiency = ((totals.cached / totals.input) * 100).toFixed(1);
            summary += `   Cached Tokens: ${totals.cached.toLocaleString()} (${cachingEfficiency}% of input)\n`;
            summary += `   Effective Input Cost: ${(totals.input - totals.cached).toLocaleString()} tokens (after caching)\n`;
        }

        if (Object.keys(breakdown).length > 1) {
            summary += `\n   Breakdown by Operation:\n`;
            for (const [op, stats] of Object.entries(breakdown)) {
                summary += `   - ${op}: ${stats.total.toLocaleString()} tokens (${stats.calls} calls)\n`;
            }
        }

        return summary;
    }

    /**
     * Reset tracker for new session
     */
    reset() {
        this.sessionTokens = [];
        this.totalInput = 0;
        this.totalOutput = 0;
        this.totalTokens = 0;
        this.totalCached = 0;
    }
}
