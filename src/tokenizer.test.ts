/**
 * Unit tests for tokenizer.ts
 *
 * Tests token counting for all supported models, edge cases,
 * tokenizer info, and token limit checking.
 */

import { describe, it, expect } from "vitest";
import { encode } from "gpt-tokenizer/encoding/o200k_base";
import {
  countTokens,
  isWithinLimit,
  decodeTokens,
  getTokenizerInfo,
} from "./tokenizer.js";

// ---------------------------------------------------------------------------
// countTokens — OpenAI Models (exact via gpt-tokenizer)
// ---------------------------------------------------------------------------

describe("countTokens — GPT-4o (exact)", () => {
  it("should count tokens for a simple phrase", () => {
    const count = countTokens("Hello World!", "gpt-4o");
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThan(10);
  });

  it("should count tokens for a longer sentence", () => {
    const count = countTokens(
      "Hello World from my MCP Server!",
      "gpt-4o",
    );
    expect(count).toBe(7);
  });

  it("should return 0 for empty string", () => {
    expect(countTokens("", "gpt-4o")).toBe(0);
  });

  it("should return 0 for whitespace-only string", () => {
    expect(countTokens("   ", "gpt-4o")).toBe(0);
  });

  it("should handle single character", () => {
    const count = countTokens("a", "gpt-4o");
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it("should handle special characters", () => {
    const count = countTokens("!@#$%^&*()", "gpt-4o");
    expect(count).toBeGreaterThan(0);
  });
});

describe("countTokens — GPT-4o-mini (exact)", () => {
  it("should give same count as GPT-4o for same encoding", () => {
    const text = "Hello World!";
    const gpt4o = countTokens(text, "gpt-4o");
    const mini = countTokens(text, "gpt-4o-mini");
    expect(mini).toBe(gpt4o); // Same o200k_base encoding
  });
});

// ---------------------------------------------------------------------------
// countTokens — Claude Models (character-based estimation)
// ---------------------------------------------------------------------------

describe("countTokens — Claude 3.5 Sonnet (estimated)", () => {
  it("should estimate ~4 chars per token", () => {
    const text = "Hello World!";
    const count = countTokens(text, "claude-3.5-sonnet");
    // 12 chars / 4 = 3 tokens
    expect(count).toBe(3);
  });

  it("should handle long text", () => {
    const text = "a".repeat(100);
    const count = countTokens(text, "claude-3.5-sonnet");
    expect(count).toBe(25); // 100 / 4 = 25
  });

  it("should handle non-multiple length", () => {
    const text = "Hello";
    const count = countTokens(text, "claude-3.5-sonnet");
    expect(count).toBe(2); // ceil(5/4) = 2
  });
});

describe("countTokens — Claude 3.5 Haiku (estimated)", () => {
  it("should use same estimation as Sonnet", () => {
    const text = "Testing token counting";
    const sonnet = countTokens(text, "claude-3.5-sonnet");
    const haiku = countTokens(text, "claude-3.5-haiku");
    expect(haiku).toBe(sonnet); // Same chars/token ratio
  });
});

// ---------------------------------------------------------------------------
// countTokens — Gemini (character-based estimation)
// ---------------------------------------------------------------------------

describe("countTokens — Gemini 1.5 Flash (estimated)", () => {
  it("should estimate ~3.5 chars per token", () => {
    const text = "Hello World!";
    const count = countTokens(text, "gemini-1.5-flash");
    // 12 chars / 3.5 = ceil(3.43) = 4
    expect(count).toBe(4);
  });

  it("should handle long text", () => {
    const text = "a".repeat(70);
    const count = countTokens(text, "gemini-1.5-flash");
    expect(count).toBe(20); // ceil(70/3.5) = 20
  });
});

// ---------------------------------------------------------------------------
// countTokens — Edge Cases
// ---------------------------------------------------------------------------

describe("countTokens — edge cases", () => {
  it("should throw for unsupported model", () => {
    expect(() =>
      countTokens("test", "gpt-3.5-turbo" as never),
    ).toThrow("Unsupported model");
  });

  it("should handle very long text for OpenAI models", () => {
    const text = "Hello World! ".repeat(1000);
    const count = countTokens(text, "gpt-4o");
    expect(count).toBeGreaterThan(1000);
    expect(count).toBeLessThan(30000);
  });

  it("should handle unicode characters", () => {
    const text = "Hello 世界! 🌍";
    const count = countTokens(text, "gpt-4o");
    expect(count).toBeGreaterThan(0);
  });

  it("should handle newlines and tabs", () => {
    const text = "Line 1\nLine 2\n\tIndented";
    const count = countTokens(text, "gpt-4o");
    expect(count).toBeGreaterThan(0);
  });

  it("should handle all models for empty text", () => {
    const models = [
      "gpt-4o",
      "gpt-4o-mini",
      "claude-3.5-sonnet",
      "claude-3.5-haiku",
      "gemini-1.5-flash",
    ] as const;
    for (const model of models) {
      expect(countTokens("", model)).toBe(0);
    }
  });
});

// ---------------------------------------------------------------------------
// isWithinLimit
// ---------------------------------------------------------------------------

describe("isWithinLimit", () => {
  it("should return token count when within limit for GPT-4o", () => {
    const result = isWithinLimit("Hello", "gpt-4o", 100);
    expect(result).not.toBe(false);
    expect(typeof result).toBe("number");
  });

  it("should return false when over limit for GPT-4o", () => {
    const longText = "Hello World! ".repeat(5000);
    const result = isWithinLimit(longText, "gpt-4o", 10);
    expect(result).toBe(false);
  });

  it("should return token count within limit for Claude", () => {
    const result = isWithinLimit("Short text", "claude-3.5-sonnet", 100);
    expect(typeof result).toBe("number");
    if (typeof result === "number") {
      expect(result).toBeGreaterThan(0);
    }
  });

  it("should handle zero limit", () => {
    const result = isWithinLimit("Hello", "gpt-4o", 0);
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// decodeTokens
// ---------------------------------------------------------------------------

describe("decodeTokens", () => {
  it("should decode tokens back to original string", () => {
    const original = "Hello World!";
    const tokens = encode(original);
    const decoded = decodeTokens(tokens);
    expect(decoded).toBe(original);
  });

  it("should round-trip encode -> decode -> encode consistently", () => {
    const original = "This is a test of the tokenizer round-trip!";
    const tokens = encode(original);
    const decoded = decodeTokens(tokens);
    const reEncoded = encode(decoded);
    expect(reEncoded).toEqual(tokens);
  });

  it("should handle empty token array", () => {
    expect(decodeTokens([])).toBe("");
  });
});

// ---------------------------------------------------------------------------
// getTokenizerInfo
// ---------------------------------------------------------------------------

describe("getTokenizerInfo", () => {
  it("should return exact info for GPT-4o", () => {
    const info = getTokenizerInfo("gpt-4o");
    expect(info).toContain("o200k_base");
    expect(info).toContain("exact");
  });

  it("should return exact info for GPT-4o-mini", () => {
    const info = getTokenizerInfo("gpt-4o-mini");
    expect(info).toContain("o200k_base");
    expect(info).toContain("exact");
  });

  it("should return approximate info for Claude models", () => {
    const sonnetInfo = getTokenizerInfo("claude-3.5-sonnet");
    const haikuInfo = getTokenizerInfo("claude-3.5-haiku");
    expect(sonnetInfo).toContain("approximate");
    expect(haikuInfo).toContain("approximate");
  });

  it("should return approximate info for Gemini", () => {
    const info = getTokenizerInfo("gemini-1.5-flash");
    expect(info).toContain("approximate");
  });
});
