/**
 * Google Gemini API Pricing Configuration
 * Updated: February 2026
 * Source: https://ai.google.dev/gemini-api/docs/pricing
 *
 * IMPORTANT: These are PRODUCTION API rates (per-token billing at scale).
 * "Free tier" on Google's site = limited sandbox usage, NOT production pricing.
 */

export interface ModelPricing {
    input: number;      // Cost per token (includes cached - Google doesn't separate)
    output: number;     // Cost per token
}

export const GEMINI_PRICING: Record<string, ModelPricing> = {
    // ═══════════════════════════════════════════════════════════════
    // FLASH MODELS (Production Pricing)
    // ═══════════════════════════════════════════════════════════════

    // Gemini 3 Flash Preview - PRIMARY MODEL
    'gemini-3-flash-preview': {
        input: 0.50 / 1_000_000,
        output: 3.00 / 1_000_000,
    },
    // Gemini 2.5 Flash - Planning/Reasoning model
    'gemini-2.5-flash': {
        input: 0.30 / 1_000_000,
        output: 2.50 / 1_000_000,
    },
    // Gemini 2.5 Flash Lite - Lightweight fallback
    'gemini-2.5-flash-lite': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },
    // Gemini 2.0 Flash - Backup model
    'gemini-2.0-flash': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },
    'gemini-2.0-flash-thinking': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },
    'gemini-2.0-flash-exp': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },
    'gemini-2.0-flash-lite': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },

    // ═══════════════════════════════════════════════════════════════
    // PRO MODELS (Production Pricing)
    // ═══════════════════════════════════════════════════════════════

    // Gemini 2.5 Pro - Only use for extremely complex reasoning
    // $1.25/1M tokens (≤200k context), $2.50/1M (>200k)
    // $10.00/1M tokens (≤200k context), $15.00/1M (>200k)
    'gemini-2.5-pro': {
        input: 1.25 / 1_000_000,
        output: 10.00 / 1_000_000,
    },

    // Gemini 3.1 Pro Preview - Most expensive, rarely needed
    // $2.00/1M tokens (≤200k context), $4.00/1M (>200k)
    // $12.00/1M tokens (≤200k context), $18.00/1M (>200k)
    'gemini-3.1-pro-preview': {
        input: 2.00 / 1_000_000,
        output: 12.00 / 1_000_000,
    },

    // Legacy alias (deprecated, maps to 2.5 Flash Lite)
    'gemini-flash-lite-latest': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
    },
};

export interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    cachedTokens: number;
}

export interface CostBreakdown {
    inputCost: number;
    outputCost: number;
    totalCost: number;
}

/**
 * Calculate cost for a model invocation
 *
 * Note: Google doesn't publish separate cached token pricing, so we bill
 * all input tokens (fresh + cached) at the standard input rate.
 *
 * Uses production API pricing (per-token billing at scale).
 * Flash models are cheaper than Pro, but not free beyond sandbox limits.
 */
export function calculateCost(
    modelName: string,
    usage: TokenUsage
): CostBreakdown {
    // Fallback to gemini-3-flash-preview (primary model) if model not found
    const pricing = GEMINI_PRICING[modelName] || GEMINI_PRICING['gemini-3-flash-preview'];

    // All input tokens (including cached) billed at input rate
    const inputCost = usage.inputTokens * pricing.input;
    const outputCost = usage.outputTokens * pricing.output;
    const totalCost = inputCost + outputCost;

    return {
        inputCost,
        outputCost,
        totalCost,
    };
}

/**
 * Format cost for display
 */
export function formatCost(cost: number): string {
    if (cost < 0.01) {
        return `$${cost.toFixed(4)}`;
    }
    return `$${cost.toFixed(3)}`;
}

/**
 * Format cost breakdown for logging
 */
export function formatCostLog(breakdown: CostBreakdown, usage: TokenUsage): string {
    const parts = [];

    // Main cost
    parts.push(`${formatCost(breakdown.totalCost)}`);

    // Show cached token info if present (for analytics, not pricing)
    if (usage.cachedTokens > 0) {
        const cachePercent = ((usage.cachedTokens / usage.inputTokens) * 100).toFixed(0);
        parts.push(`(${cachePercent}% cached)`);
    }

    return parts.join(' ');
}
