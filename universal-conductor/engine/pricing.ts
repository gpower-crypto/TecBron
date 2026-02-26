/**
 * Google Gemini API Pricing Configuration
 * Updated: February 2026
 * Source: https://ai.google.dev/pricing
 */

export interface ModelPricing {
    input: number;      // Cost per token
    output: number;     // Cost per token
    cached: number;     // Cost per cached token (75% discount)
}

export const GEMINI_PRICING: Record<string, ModelPricing> = {
    'gemini-2.5-pro': {
        input: 1.25 / 1_000_000,
        output: 5.00 / 1_000_000,
        cached: 0.3125 / 1_000_000,  // 75% discount
    },
    'gemini-2.0-flash': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
        cached: 0.025 / 1_000_000,   // 75% discount
    },
    'gemini-2.0-flash-thinking': {
        input: 0.10 / 1_000_000,
        output: 0.40 / 1_000_000,
        cached: 0.025 / 1_000_000,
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
    cachedCost: number;
    totalCost: number;
    savings: number;  // How much saved via caching
}

/**
 * Calculate cost for a model invocation
 */
export function calculateCost(
    modelName: string,
    usage: TokenUsage
): CostBreakdown {
    const pricing = GEMINI_PRICING[modelName] || GEMINI_PRICING['gemini-2.0-flash'];

    const freshTokens = usage.inputTokens - usage.cachedTokens;

    const inputCost = freshTokens * pricing.input;
    const cachedCost = usage.cachedTokens * pricing.cached;
    const outputCost = usage.outputTokens * pricing.output;
    const totalCost = inputCost + cachedCost + outputCost;

    // Calculate savings: what it would have cost without caching
    const costWithoutCache = usage.cachedTokens * pricing.input;
    const savings = costWithoutCache - cachedCost;

    return {
        inputCost,
        outputCost,
        cachedCost,
        totalCost,
        savings,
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

    // Savings indicator
    if (breakdown.savings > 0) {
        parts.push(`(saved ${formatCost(breakdown.savings)} via caching)`);
    }

    return parts.join(' ');
}
