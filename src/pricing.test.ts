/**
 * Unit tests for pricing.ts
 *
 * Tests model pricing data, currency conversion, cost calculation,
 * model listing, and model validation.
 */

import { describe, it, expect } from "vitest";
import {
  MODEL_PRICING,
  formatCost,
  calculateCost,
  getAllModels,
  isSupportedModel,
} from "./pricing.js";

// ---------------------------------------------------------------------------
// MODEL_PRICING
// ---------------------------------------------------------------------------

describe("MODEL_PRICING", () => {
  it("should have exactly 5 supported models", () => {
    expect(Object.keys(MODEL_PRICING)).toHaveLength(5);
  });

  it("should have positive input and output costs for all models", () => {
    for (const [model, pricing] of Object.entries(MODEL_PRICING)) {
      expect(pricing.inputPer1K).toBeGreaterThan(0);
      expect(pricing.outputPer1K).toBeGreaterThan(0);
      expect(pricing.provider).toBeTruthy();
    }
  });

  it("should have GPT-4o as more expensive than GPT-4o-mini", () => {
    expect(MODEL_PRICING["gpt-4o"].inputPer1K).toBeGreaterThan(
      MODEL_PRICING["gpt-4o-mini"].inputPer1K,
    );
  });

  it("should have Claude 3.5 Sonnet as more expensive than Haiku", () => {
    expect(MODEL_PRICING["claude-3.5-sonnet"].inputPer1K).toBeGreaterThan(
      MODEL_PRICING["claude-3.5-haiku"].inputPer1K,
    );
  });

  it("should have correct provider names", () => {
    expect(MODEL_PRICING["gpt-4o"].provider).toBe("OpenAI");
    expect(MODEL_PRICING["gpt-4o-mini"].provider).toBe("OpenAI");
    expect(MODEL_PRICING["claude-3.5-sonnet"].provider).toBe("Anthropic");
    expect(MODEL_PRICING["claude-3.5-haiku"].provider).toBe("Anthropic");
    expect(MODEL_PRICING["gemini-1.5-flash"].provider).toBe("Google");
  });

  it("should have output cost higher than input cost for all models", () => {
    for (const pricing of Object.values(MODEL_PRICING)) {
      expect(pricing.outputPer1K).toBeGreaterThan(pricing.inputPer1K);
    }
  });
});

// ---------------------------------------------------------------------------
// formatCost
// ---------------------------------------------------------------------------

describe("formatCost", () => {
  it("should format USD correctly", () => {
    expect(formatCost(0.0025, "USD")).toBe("$0.002500");
  });

  it("should format USD with zero correctly", () => {
    expect(formatCost(0, "USD")).toBe("$0.000000");
  });

  it("should format USD small values correctly", () => {
    expect(formatCost(0.000015, "USD")).toBe("$0.000015");
  });

  it("should format INR correctly (1 USD = 83 INR)", () => {
    expect(formatCost(1, "INR")).toBe("₹83.00");
  });

  it("should format INR small values correctly", () => {
    expect(formatCost(0.0025, "INR")).toBe("₹0.21");
  });

  it("should format INR zero correctly", () => {
    expect(formatCost(0, "INR")).toBe("₹0.00");
  });

  it("should format INR large values correctly", () => {
    expect(formatCost(10.5, "INR")).toBe("₹871.50");
  });
});

// ---------------------------------------------------------------------------
// calculateCost
// ---------------------------------------------------------------------------

describe("calculateCost", () => {
  it("should calculate cost for GPT-4o correctly (1000 input, 500 output)", () => {
    const cost = calculateCost(1000, 500, "gpt-4o");
    expect(cost.inputCost).toBeCloseTo(0.0025, 6);    // 1000/1000 * 0.0025
    expect(cost.outputCost).toBeCloseTo(0.005, 6);     // 500/1000 * 0.01
    expect(cost.totalCost).toBeCloseTo(0.0075, 6);
  });

  it("should calculate cost for GPT-4o-mini correctly", () => {
    const cost = calculateCost(2000, 1000, "gpt-4o-mini");
    expect(cost.inputCost).toBeCloseTo(0.0003, 6);     // 2000/1000 * 0.00015
    expect(cost.outputCost).toBeCloseTo(0.0006, 6);    // 1000/1000 * 0.0006
    expect(cost.totalCost).toBeCloseTo(0.0009, 6);
  });

  it("should calculate cost for Claude 3.5 Sonnet correctly", () => {
    const cost = calculateCost(500, 200, "claude-3.5-sonnet");
    expect(cost.inputCost).toBeCloseTo(0.0015, 6);     // 500/1000 * 0.003
    expect(cost.outputCost).toBeCloseTo(0.003, 6);     // 200/1000 * 0.015
    expect(cost.totalCost).toBeCloseTo(0.0045, 6);
  });

  it("should calculate cost for Claude 3.5 Haiku correctly", () => {
    const cost = calculateCost(100, 50, "claude-3.5-haiku");
    expect(cost.inputCost).toBeCloseTo(0.0001, 6);     // 100/1000 * 0.001
    expect(cost.outputCost).toBeCloseTo(0.00025, 6);   // 50/1000 * 0.005
    expect(cost.totalCost).toBeCloseTo(0.00035, 6);
  });

  it("should calculate cost for Gemini 1.5 Flash correctly", () => {
    const cost = calculateCost(1000, 1000, "gemini-1.5-flash");
    expect(cost.inputCost).toBeCloseTo(0.0015, 6);     // 1000/1000 * 0.0015
    expect(cost.outputCost).toBeCloseTo(0.009, 6);     // 1000/1000 * 0.009
    expect(cost.totalCost).toBeCloseTo(0.0105, 6);
  });

  it("should return zero cost for zero tokens", () => {
    const cost = calculateCost(0, 0, "gpt-4o");
    expect(cost.inputCost).toBe(0);
    expect(cost.outputCost).toBe(0);
    expect(cost.totalCost).toBe(0);
  });

  it("should handle fractional token counts", () => {
    const cost = calculateCost(1, 1, "gpt-4o");
    expect(cost.inputCost).toBeCloseTo(0.0000025, 10);  // 1/1000 * 0.0025
    expect(cost.outputCost).toBeCloseTo(0.00001, 10);   // 1/1000 * 0.01
  });

  it("should return total as sum of input and output", () => {
    const cost = calculateCost(750, 300, "gpt-4o-mini");
    expect(cost.totalCost).toBeCloseTo(cost.inputCost + cost.outputCost, 10);
  });
});

// ---------------------------------------------------------------------------
// getAllModels
// ---------------------------------------------------------------------------

describe("getAllModels", () => {
  it("should return 5 models", () => {
    const models = getAllModels();
    expect(models).toHaveLength(5);
  });

  it("should include all expected model IDs", () => {
    const models = getAllModels();
    expect(models).toContain("gpt-4o");
    expect(models).toContain("gpt-4o-mini");
    expect(models).toContain("claude-3.5-sonnet");
    expect(models).toContain("claude-3.5-haiku");
    expect(models).toContain("gemini-1.5-flash");
  });

  it("should not return duplicate models", () => {
    const models = getAllModels();
    const unique = new Set(models);
    expect(unique.size).toBe(models.length);
  });
});

// ---------------------------------------------------------------------------
// isSupportedModel
// ---------------------------------------------------------------------------

describe("isSupportedModel", () => {
  it("should return true for supported models", () => {
    expect(isSupportedModel("gpt-4o")).toBe(true);
    expect(isSupportedModel("gpt-4o-mini")).toBe(true);
    expect(isSupportedModel("claude-3.5-sonnet")).toBe(true);
    expect(isSupportedModel("claude-3.5-haiku")).toBe(true);
    expect(isSupportedModel("gemini-1.5-flash")).toBe(true);
  });

  it("should return false for unsupported models", () => {
    expect(isSupportedModel("gpt-3.5-turbo")).toBe(false);
    expect(isSupportedModel("claude-2")).toBe(false);
    expect(isSupportedModel("")).toBe(false);
    expect(isSupportedModel("random-model")).toBe(false);
  });

  it("should return false for undefined or null", () => {
    expect(isSupportedModel(undefined as unknown as string)).toBe(false);
    expect(isSupportedModel(null as unknown as string)).toBe(false);
  });

  it("should act as a type guard (narrow ModelId)", () => {
    const model: string = "gpt-4o";
    if (isSupportedModel(model)) {
      // model should be narrowed to ModelId here
      expect(MODEL_PRICING[model]).toBeDefined();
    }
  });
});
