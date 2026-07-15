/**
 * Token counting logic for various AI models.
 *
 * - OpenAI models (GPT-4o, GPT-4o-mini): Uses the `gpt-tokenizer` library
 *   with the `o200k_base` encoding for accurate token counts.
 * - Anthropic models (Claude): Uses character-based estimation (~4 chars/token).
 * - Google models (Gemini): Uses character-based estimation (~3.5 chars/token).
 */

/**
 * Import the o200k_base encoding from gpt-tokenizer.
 * This is the correct encoding for GPT-4o and GPT-4o-mini models.
 * For other OpenAI models (GPT-4, GPT-3.5), cl100k_base would be used.
 */
import {
  encode,
  decode,
  isWithinTokenLimit,
} from "gpt-tokenizer/encoding/o200k_base";

import type { ModelId } from "./types.js";
import { isSupportedModel } from "./pricing.js";

// ---------------------------------------------------------------------------
// Token Estimators
// ---------------------------------------------------------------------------

/**
 * Estimated characters per token for each model family.
 * These are approximate ratios used when an official tokenizer is unavailable.
 */
const CHARS_PER_TOKEN: Record<string, number> = {
  claude: 4.0,   // ~4 chars per token for Anthropic models
  gemini: 3.5,   // ~3.5 chars per token for Google models
};

/**
 * Count the number of tokens in the given text for the specified model.
 *
 * For supported OpenAI models, this uses the official `gpt-tokenizer`
 * library. For other models, it falls back to character-based estimation.
 *
 * @param text - The text to count tokens for.
 * @param model - The target AI model identifier.
 * @returns The number of tokens.
 */
export function countTokens(text: string, model: ModelId): number {
  if (!isSupportedModel(model)) {
    throw new Error(`Unsupported model: ${model}`);
  }

  if (!text || text.trim().length === 0) {
    return 0;
  }

  // Use gpt-tokenizer for OpenAI models (uses o200k_base for GPT-4o family)
  if (model === "gpt-4o" || model === "gpt-4o-mini") {
    try {
      const tokens = encode(text);
      return tokens.length;
    } catch (error) {
      console.error(
        `[tokenizer] gpt-tokenizer encoding failed for ${model}:`,
        error,
      );
      // Fallback to character estimation
      return estimateCharsToTokens(text, 4.0);
    }
  }

  // Character-based estimation for Claude models
  if (model === "claude-3.5-sonnet" || model === "claude-3.5-haiku") {
    return estimateCharsToTokens(text, CHARS_PER_TOKEN.claude);
  }

  // Character-based estimation for Gemini models
  if (model === "gemini-1.5-flash") {
    return estimateCharsToTokens(text, CHARS_PER_TOKEN.gemini);
  }

  // Fallback: generic estimation
  return estimateCharsToTokens(text, 4.0);
}

/**
 * Estimate tokens from character count using a chars-per-token ratio.
 */
function estimateCharsToTokens(text: string, charsPerToken: number): number {
  const charCount = text.length;
  return Math.ceil(charCount / charsPerToken);
}

/**
 * Check if the given text is within the specified token limit for a model.
 * Returns the number of tokens used if within limit, or false if over.
 */
export function isWithinLimit(
  text: string,
  model: ModelId,
  limit: number,
): number | false {
  if (model === "gpt-4o" || model === "gpt-4o-mini") {
    try {
      return isWithinTokenLimit(text, limit);
    } catch {
      // Fallback to count + compare
      const tokens = countTokens(text, model);
      return tokens <= limit ? tokens : false;
    }
  }
  const tokens = countTokens(text, model);
  return tokens <= limit ? tokens : false;
}

/**
 * Decode tokens back to text (OpenAI models only).
 */
export function decodeTokens(tokens: number[]): string {
  return decode(tokens);
}

/**
 * Get a human-readable description of the tokenizer used for a model.
 */
export function getTokenizerInfo(model: ModelId): string {
  if (model === "gpt-4o" || model === "gpt-4o-mini") {
    return "OpenAI o200k_base (via gpt-tokenizer) — exact";
  }
  if (model === "claude-3.5-sonnet" || model === "claude-3.5-haiku") {
    return "Character-based estimation (~4 chars/token) — approximate";
  }
  if (model === "gemini-1.5-flash") {
    return "Character-based estimation (~3.5 chars/token) — approximate";
  }
  return "Unknown tokenizer";
}
