/**
 * TypeScript type definitions for the AI Token Cost Optimization MCP Server.
 */

/** Supported AI model identifiers */
export type ModelId =
  | "gpt-4o"
  | "gpt-4o-mini"
  | "claude-3.5-sonnet"
  | "claude-3.5-haiku"
  | "gemini-1.5-flash";

/** Supported currency codes */
export type Currency = "USD" | "INR";

/** Result from counting tokens */
export interface TokenCountResult {
  model: ModelId;
  token_count: number;
  character_count: number;
  estimated_input_cost: string;
  currency: Currency;
}

/** Result from estimating API call cost */
export interface CostEstimate {
  model: ModelId;
  provider: string;
  input_tokens: number;
  output_tokens: number;
  input_cost: string;
  output_cost: string;
  total_cost: string;
  currency: Currency;
}

/** A single model comparison entry */
export interface ModelComparisonEntry {
  model: ModelId;
  provider: string;
  input_cost: string;
  output_cost: string;
  total_cost: string;
  currency: Currency;
}

/** A suggestion for optimizing a prompt */
export interface OptimizationSuggestion {
  suggestion: string;
  estimated_savings_percent: number;
}

/** Result from optimizing a prompt */
export interface OptimizationResult {
  original_token_count: number;
  suggested_improvements: OptimizationSuggestion[];
  best_model_recommendation: string;
}

/** Pricing info for a single model */
export interface ModelPricing {
  inputPer1K: number;
  outputPer1K: number;
  provider: string;
}
