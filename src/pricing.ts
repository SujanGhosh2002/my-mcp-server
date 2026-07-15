/**
 * Model pricing data and currency conversion utilities.
 *
 * Pricing is in USD per 1,000 tokens (input and output).
 * Rates reflect standard pay-as-you-go API pricing as of July 2026.
 */

import type { Currency, ModelId, ModelPricing } from "./types.js";

// ---------------------------------------------------------------------------
// Model Pricing Table
// ---------------------------------------------------------------------------

/**
 * Comprehensive pricing data for all supported AI models.
 * Prices are USD per 1,000 tokens (input / output).
 */
export const MODEL_PRICING: Record<ModelId, ModelPricing> = {
  "gpt-4o": {
    inputPer1K: 0.0025,
    outputPer1K: 0.01,
    provider: "OpenAI",
  },
  "gpt-4o-mini": {
    inputPer1K: 0.00015,
    outputPer1K: 0.0006,
    provider: "OpenAI",
  },
  "claude-3.5-sonnet": {
    inputPer1K: 0.003,
    outputPer1K: 0.015,
    provider: "Anthropic",
  },
  "claude-3.5-haiku": {
    inputPer1K: 0.001,
    outputPer1K: 0.005,
    provider: "Anthropic",
  },
  "gemini-1.5-flash": {
    inputPer1K: 0.0015,
    outputPer1K: 0.009,
    provider: "Google",
  },
};

// ---------------------------------------------------------------------------
// Currency Conversion
// ---------------------------------------------------------------------------

/** USD to INR conversion rate (approximate, July 2026) */
const USD_TO_INR = 83;

/**
 * Convert a USD amount to the requested currency.
 * Returns the formatted string with the currency symbol.
 */
export function formatCost(amountUsd: number, currency: Currency): string {
  if (currency === "INR") {
    const inr = amountUsd * USD_TO_INR;
    return `₹${inr.toFixed(2)}`;
  }
  return `$${amountUsd.toFixed(6)}`;
}

/**
 * Calculate the cost of a given number of tokens.
 */
export function calculateCost(
  inputTokens: number,
  outputTokens: number,
  model: ModelId,
): { inputCost: number; outputCost: number; totalCost: number } {
  const pricing = MODEL_PRICING[model];
  const inputCost = (inputTokens / 1000) * pricing.inputPer1K;
  const outputCost = (outputTokens / 1000) * pricing.outputPer1K;
  return {
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

/**
 * Get all supported model IDs.
 */
export function getAllModels(): ModelId[] {
  return Object.keys(MODEL_PRICING) as ModelId[];
}

/**
 * Check if a model ID is supported.
 */
export function isSupportedModel(model: string): model is ModelId {
  return model != null && model in MODEL_PRICING;
}
