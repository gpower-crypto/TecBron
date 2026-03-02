/**
 * Usage-Based Billing System
 *
 * Implements prepaid wallet with usage-based deduction (Anthropic/Cursor model).
 * - Credits = Dollars (1:1)
 * - Subscription = Prepaid monthly wallet
 * - Internal metering with 1.7x markup
 * - Guardrails: $0.40 minimum (waived for error fixes), $5.00 maximum per generation
 */

import { supabase } from '../auth/supabase.js';
import { CostBreakdown } from '../utils/cost-tracker.js';

// ─────────────────────────────────────────────────────────────────────────
// Pricing Constants
// ─────────────────────────────────────────────────────────────────────────

export const BILLING_CONFIG = {
    /** Markup multiplier (1.7x = 70% gross margin) */
    MARKUP: 1.7,

    /** Minimum charge per generation (prevents margin leaks on tiny jobs) */
    MINIMUM_CHARGE: 0.40,

    /** Maximum charge per generation (cap to prevent runaway costs) */
    MAXIMUM_CHARGE: 5.00,

    /** Base overhead for Figma orchestration (parsing, registry, routing) */
    FIGMA_OVERHEAD: 0.20
};

// ─────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────

export interface DeductionMetadata {
    generationType: 'quick' | 'figma';
    framesProcessed?: number;
    projectId?: string;
    costBreakdown: CostBreakdown;
    prompt?: string; // For detecting error fix attempts
}

export interface DeductionResult {
    success: boolean;
    apiCost: number;
    chargedAmount: number;
    remainingBalance: number;
    unlimited?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────
// Main Deduction Function
// ─────────────────────────────────────────────────────────────────────────

/**
 * Deduct usage cost from user's prepaid balance.
 *
 * Formula:
 * ```
 * deduction = max(
 *   MINIMUM_CHARGE,           // $0.40 floor
 *   min(
 *     (apiCost + overhead) × MARKUP,  // Actual cost with margin
 *     MAXIMUM_CHARGE          // $5.00 cap
 *   )
 * )
 * ```
 *
 * @param userId - User UUID
 * @param apiCost - Actual API cost (sum of all LLM calls)
 * @param metadata - Generation metadata for logging
 * @returns Deduction result with remaining balance
 * @throws Error if deduction fails or insufficient balance
 */
export async function deductUsageCost(
    userId: string,
    apiCost: number,
    metadata: DeductionMetadata
): Promise<DeductionResult> {
    // Calculate overhead (Figma has orchestration overhead, quick doesn't)
    const overhead = metadata.generationType === 'figma' ? BILLING_CONFIG.FIGMA_OVERHEAD : 0;

    // Apply markup
    let chargedAmount = (apiCost + overhead) * BILLING_CONFIG.MARKUP;

    // Detect error fix attempts (no minimum floor for fixes)
    const isErrorFix = metadata.prompt?.includes('Fix this runtime error')
                    || metadata.prompt?.includes('runtime error in the preview')
                    || metadata.prompt?.includes('**Error Message:**');

    // Apply guardrails
    if (isErrorFix) {
        // Error fixes: markup only, no minimum floor (still respect maximum)
        chargedAmount = Math.min(chargedAmount, BILLING_CONFIG.MAXIMUM_CHARGE);
    } else {
        // Regular generations: apply minimum floor
        chargedAmount = Math.max(
            BILLING_CONFIG.MINIMUM_CHARGE,
            Math.min(chargedAmount, BILLING_CONFIG.MAXIMUM_CHARGE)
        );
    }

    // Round to 4 decimal places (cent precision)
    chargedAmount = Math.round(chargedAmount * 10000) / 10000;

    // Deduct from user balance via RPC (handles pro users and balance checks)
    const { data, error } = await supabase.rpc('deduct_usage_cost', {
        user_id_param: userId,
        amount_param: chargedAmount
    });

    if (error) {
        console.error('❌ [Billing] Failed to deduct usage cost:', error);
        throw new Error('Failed to deduct usage cost: ' + error.message);
    }

    if (!data.success) {
        console.error('❌ [Billing] Insufficient balance:', data);
        throw new Error(data.error || 'Insufficient balance');
    }

    // Log to usage table for analytics
    await logUsage(userId, apiCost, chargedAmount, metadata);

    // Return result
    return {
        success: true,
        apiCost,
        chargedAmount,
        remainingBalance: data.remaining_balance,
        unlimited: data.unlimited || false
    };
}

// ─────────────────────────────────────────────────────────────────────────
// Usage Logging
// ─────────────────────────────────────────────────────────────────────────

/**
 * Log usage to database for analytics and billing history
 */
async function logUsage(
    userId: string,
    apiCost: number,
    chargedAmount: number,
    metadata: DeductionMetadata
): Promise<void> {
    // Detect error fix for logging
    const isErrorFix = metadata.prompt?.includes('Fix this runtime error')
                    || metadata.prompt?.includes('runtime error in the preview')
                    || metadata.prompt?.includes('**Error Message:**');

    const { error } = await supabase.from('usage').insert({
        user_id: userId,
        action: 'generation',  // ✅ FIX: Must be 'generation' (constraint allows only this value)
        generation_type: metadata.generationType,
        frames_processed: metadata.framesProcessed || 1,
        api_cost_usd: apiCost,
        charged_amount_usd: chargedAmount,
        markup_multiplier: BILLING_CONFIG.MARKUP,
        cost_breakdown: metadata.costBreakdown,
        metadata: {
            project_id: metadata.projectId,
            figma_overhead: metadata.generationType === 'figma' ? BILLING_CONFIG.FIGMA_OVERHEAD : 0,
            is_error_fix: isErrorFix,
            minimum_charge_waived: isErrorFix && chargedAmount < BILLING_CONFIG.MINIMUM_CHARGE
        }
    });

    if (error) {
        console.error('⚠️  [Billing] Failed to log usage:', error);
        // Don't throw - logging failure shouldn't block generation
    }
}

// ─────────────────────────────────────────────────────────────────────────
// Balance Check Helper
// ─────────────────────────────────────────────────────────────────────────

/**
 * Check if user has sufficient balance for generation.
 * Use before starting generation to avoid wasted compute.
 */
export async function checkSufficientBalance(userId: string): Promise<{
    sufficient: boolean;
    balance: number;
    required: number;
    tier: string;
}> {
    const { data: profile } = await supabase
        .from('profiles')
        .select('credit_balance, subscription_tier')
        .eq('id', userId)
        .single();

    if (!profile) {
        return { sufficient: false, balance: 0, required: BILLING_CONFIG.MINIMUM_CHARGE, tier: 'free' };
    }

    // Pro users always have sufficient balance
    if (profile.subscription_tier === 'pro') {
        return { sufficient: true, balance: -1, required: 0, tier: 'pro' };
    }

    // Check if balance >= minimum charge
    const sufficient = profile.credit_balance >= BILLING_CONFIG.MINIMUM_CHARGE;

    return {
        sufficient,
        balance: profile.credit_balance,
        required: BILLING_CONFIG.MINIMUM_CHARGE,
        tier: profile.subscription_tier
    };
}
