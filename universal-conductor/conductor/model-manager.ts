/**
 * Model Manager
 *
 * Singleton that maintains an ordered fallback chain of Gemini models.
 * When a model hits its rate limit or daily quota, it automatically
 * switches to the next available model so generation never gets stuck.
 *
 * Fallback chain (latest → stable):
 *   gemini-3-flash-preview → gemini-2.5-flash → gemini-2.0-flash → gemini-1.5-flash → gemini-2.0-flash-lite
 */

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { logger } from "./utils/logger.js";

// Ordered fallback chain — models tried in sequence
export const FLASH_CHAIN = [
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-3-flash-preview", // Latest preview (1M/65K, thinking)
    "gemini-2.5-flash", // Stable mid-size (1M/65K, thinking)
    "gemini-flash-latest", // Always latest stable (1M/65K, thinking        // Lighter 2.5 (1M/65K, thinking)
    "gemini-2.0-flash", // Older but reliable (1M/8K)
    "gemini-flash-lite-latest", // Latest lite (1M/65K, thinking)
] as const;

export type FlashModel = (typeof FLASH_CHAIN)[number];

interface ModelState {
    // Until when this model is on RPM cooldown (0 = available)
    cooldownUntil: number;
    // True if daily quota is exhausted — don't use until next day
    dailyExhausted: boolean;
}

class ModelManager {
    private states = new Map<FlashModel, ModelState>();

    private getState(model: FlashModel): ModelState {
        if (!this.states.has(model)) {
            this.states.set(model, { cooldownUntil: 0, dailyExhausted: false });
        }
        return this.states.get(model)!;
    }

    private isAvailable(model: FlashModel): boolean {
        const s = this.getState(model);
        if (s.dailyExhausted) return false;
        if (s.cooldownUntil > Date.now()) return false;
        return true;
    }

    /**
     * Returns the best currently available model.
     * Falls back down the chain if earlier models are limited.
     */
    getBestModel(): FlashModel {
        for (const model of FLASH_CHAIN) {
            if (this.isAvailable(model)) return model;
        }
        // All in cooldown — return first non-exhausted model and let it handle waiting
        for (const model of FLASH_CHAIN) {
            if (!this.getState(model).dailyExhausted) return model;
        }
        // Last resort
        return FLASH_CHAIN[0];
    }

    /**
     * Report that a model hit its per-minute rate limit.
     * Puts it on cooldown for the suggested delay, then returns next best model.
     */
    reportRateLimit(model: string, retryAfterMs: number): FlashModel {
        const m = model as FlashModel;
        if (FLASH_CHAIN.includes(m)) {
            this.getState(m).cooldownUntil = Date.now() + retryAfterMs;
        }
        const next = this.getBestModel();
        if (next !== m) {
            logger.info(`🔄 Model ${m} rate limited → switching to ${next}`);
        }
        return next;
    }

    /**
     * Report that a model hit its daily quota.
     * Marks it exhausted permanently (for this process lifetime), returns next best.
     */
    reportQuotaExhausted(model: string): FlashModel {
        const m = model as FlashModel;
        if (FLASH_CHAIN.includes(m)) {
            this.getState(m).dailyExhausted = true;
        }
        const next = this.getBestModel();
        logger.warn(
            `⚠️  Model ${m} daily quota exhausted → permanently switching to ${next}`,
        );
        return next;
    }

    /**
     * Create a ChatGoogleGenerativeAI instance using the best available model.
     */
    createInstance(temperature = 0.7): ChatGoogleGenerativeAI {
        const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("GOOGLE_API_KEY / GEMINI_API_KEY not set");
        return new ChatGoogleGenerativeAI({
            model: this.getBestModel(),
            temperature,
            apiKey,
            streamUsage: true, // CRITICAL: Enable usage_metadata in streaming responses
        });
    }

    /**
     * Create a named instance for a specific model (used by router etc).
     */
    createInstanceForModel(
        model: string,
        temperature = 0,
    ): ChatGoogleGenerativeAI {
        const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("GOOGLE_API_KEY / GEMINI_API_KEY not set");
        return new ChatGoogleGenerativeAI({
            model,
            temperature,
            apiKey,
            streamUsage: true, // CRITICAL: Enable usage_metadata in streaming responses
        });
    }
}

/** Singleton — shared across all pipeline instances in this process */
export const modelManager = new ModelManager();
