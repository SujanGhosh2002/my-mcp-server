#!/usr/bin/env node

/**
 * MCP Server: AI Token Cost Optimization
 * ============================================================
 * Production-ready MCP server that provides tools to count tokens,
 * estimate API costs, optimize prompts, and compare AI model pricing.
 *
 * Tools:
 *   1. count_tokens    - Count tokens in text for any AI model
 *   2. estimate_cost   - Estimate API call cost for a prompt
 *   3. optimize_prompt - Analyze a prompt for token savings
 *   4. compare_models  - Compare costs across all supported models
 *
 * Compatible with:
 *   - @modelcontextprotocol/sdk ^1.29.0
 *   - Cline / Claude Desktop / any MCP-compatible client
 */

// ---------------------------------------------------------------------------
// Imports
// ---------------------------------------------------------------------------

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { countTokens, getTokenizerInfo } from "./tokenizer.js";
import {
  MODEL_PRICING,
  calculateCost,
  formatCost,
  getAllModels,
  isSupportedModel,
} from "./pricing.js";
import type { Currency, ModelId } from "./types.js";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const SERVER_NAME = "my-mcp-server";
const SERVER_VERSION = "2.0.0";

// ---------------------------------------------------------------------------
// 1. Create the MCP Server Instance
// ---------------------------------------------------------------------------

const server = new McpServer({
  name: SERVER_NAME,
  version: SERVER_VERSION,
});

// ---------------------------------------------------------------------------
// 2. Register Tools
// ---------------------------------------------------------------------------

// -----------------------------------------------------------------------
// Tool 1: count_tokens
// -----------------------------------------------------------------------

server.registerTool(
  "count_tokens",
  {
    title: "Count Tokens",
    description:
      "Counts the number of tokens in a given text for a specified AI model. " +
      "Supports OpenAI (GPT-4o, GPT-4o-mini), Anthropic (Claude 3.5 Sonnet, " +
      "Claude 3.5 Haiku), and Google (Gemini 1.5 Flash) models. " +
      "Also estimates the input cost.",
    inputSchema: z.object({
      text: z
        .string()
        .min(1, "Text cannot be empty")
        .describe("The text content to count tokens for"),
      model: z
        .string()
        .refine((val) => isSupportedModel(val), {
          message:
            "Unsupported model. Supported: gpt-4o, gpt-4o-mini, claude-3.5-sonnet, claude-3.5-haiku, gemini-1.5-flash",
        })
        .describe(
          "The AI model identifier (gpt-4o, gpt-4o-mini, claude-3.5-sonnet, claude-3.5-haiku, gemini-1.5-flash)",
        ),
      currency: z
        .enum(["USD", "INR"])
        .optional()
        .default("USD")
        .describe("Currency for cost display: USD or INR"),
    }),
  },
  async (args) => {
    try {
      const model = args.model as ModelId;
      const currency = (args.currency ?? "USD") as Currency;

      console.error(
        `[count_tokens] Counting tokens for model=${model}, text_length=${args.text.length}`,
      );

      const tokenCount = countTokens(args.text, model);
      const tokenizerInfo = getTokenizerInfo(model);
      const cost = calculateCost(tokenCount, 0, model);

      const result = {
        model,
        token_count: tokenCount,
        character_count: args.text.length,
        tokenizer: tokenizerInfo,
        estimated_input_cost: formatCost(cost.inputCost, currency),
        currency,
      };

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      console.error("[count_tokens] Error:", error);
      return {
        content: [
          {
            type: "text" as const,
            text: `Error counting tokens: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// -----------------------------------------------------------------------
// Tool 2: estimate_cost
// -----------------------------------------------------------------------

server.registerTool(
  "estimate_cost",
  {
    title: "Estimate API Cost",
    description:
      "Estimates the monetary cost of an AI API call. Provide your input " +
      "prompt text and the expected number of output tokens. Returns the " +
      "estimated cost split by input/output and the total. Supports USD and INR.",
    inputSchema: z.object({
      prompt: z
        .string()
        .min(1, "Prompt cannot be empty")
        .describe("The input prompt text to estimate cost for"),
      estimated_output_tokens: z
        .number()
        .int()
        .positive()
        .default(500)
        .describe("Expected number of output (completion) tokens"),
      model: z
        .string()
        .refine((val) => isSupportedModel(val), {
          message:
            "Unsupported model. Supported: gpt-4o, gpt-4o-mini, claude-3.5-sonnet, claude-3.5-haiku, gemini-1.5-flash",
        })
        .describe(
          "The AI model identifier (gpt-4o, gpt-4o-mini, claude-3.5-sonnet, claude-3.5-haiku, gemini-1.5-flash)",
        ),
      currency: z
        .enum(["USD", "INR"])
        .optional()
        .default("USD")
        .describe("Currency for cost display: USD or INR"),
    }),
  },
  async (args) => {
    try {
      const model = args.model as ModelId;
      const currency = (args.currency ?? "USD") as Currency;
      const outputTokens = args.estimated_output_tokens;

      console.error(
        `[estimate_cost] Estimating cost for model=${model}, output_tokens=${outputTokens}`,
      );

      const inputTokens = countTokens(args.prompt, model);
      const cost = calculateCost(inputTokens, outputTokens, model);

      const result = {
        model,
        provider: MODEL_PRICING[model].provider,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        input_cost: formatCost(cost.inputCost, currency),
        output_cost: formatCost(cost.outputCost, currency),
        total_cost: formatCost(cost.totalCost, currency),
        currency,
      };

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      console.error("[estimate_cost] Error:", error);
      return {
        content: [
          {
            type: "text" as const,
            text: `Error estimating cost: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// -----------------------------------------------------------------------
// Tool 3: optimize_prompt
// -----------------------------------------------------------------------

server.registerTool(
  "optimize_prompt",
  {
    title: "Optimize Prompt",
    description:
      "Analyzes a prompt and provides actionable suggestions to reduce " +
      "token usage while preserving the core meaning. Also recommends the " +
      "most cost-effective model for the given content.",
    inputSchema: z.object({
      prompt: z
        .string()
        .min(1, "Prompt cannot be empty")
        .describe("The prompt text to analyze and optimize"),
      model: z
        .string()
        .refine((val) => isSupportedModel(val), {
          message:
            "Unsupported model. Supported: gpt-4o, gpt-4o-mini, claude-3.5-sonnet, claude-3.5-haiku, gemini-1.5-flash",
        })
        .describe(
          "The AI model identifier to analyze against",
        ),
    }),
  },
  async (args) => {
    try {
      const model = args.model as ModelId;
      const text = args.prompt;

      console.error(
        `[optimize_prompt] Analyzing prompt for model=${model}, length=${text.length}`,
      );

      const originalTokens = countTokens(text, model);
      const improvements: Array<{ suggestion: string; estimated_savings_percent: number }> = [];

      // Analysis 1: Trim whitespace
      const trimmed = text.trim();
      const trimmedTokens = countTokens(trimmed, model);
      if (trimmedTokens < originalTokens) {
        const savings = Math.round(
          ((originalTokens - trimmedTokens) / originalTokens) * 100,
        );
        if (savings > 0) {
          improvements.push({
            suggestion:
              "Remove leading/trailing whitespace and unnecessary blank lines.",
            estimated_savings_percent: savings,
          });
        }
      }

      // Analysis 2: Check for verbose phrases
      const verbosePatterns = [
        { pattern: /\b(I would like you to|Could you please|Can you please)\b/gi, replacement: "", saving: 5 },
        { pattern: /\b(in order to|for the purpose of)\b/gi, replacement: "to", saving: 3 },
        { pattern: /\b(due to the fact that|owing to the fact that)\b/gi, replacement: "because", saving: 4 },
        { pattern: /\b(at this point in time|at the present time)\b/gi, replacement: "now", saving: 3 },
        { pattern: /\b(in the event that|under the circumstances that)\b/gi, replacement: "if", saving: 4 },
        { pattern: /\b(it is important to note that|please note that)\b/gi, replacement: "", saving: 3 },
      ];

      for (const { pattern, replacement, saving } of verbosePatterns) {
        if (pattern.test(text)) {
          improvements.push({
            suggestion: `Replace verbose phrases ('${pattern.source.slice(0, 30)}...') with '${replacement || "shorter alternative"}'.`,
            estimated_savings_percent: saving,
          });
        }
      }

      // Analysis 3: Suggest model if text is large
      const totalChars = text.length;
      if (totalChars > 1000) {
        improvements.push({
          suggestion:
            "Consider using GPT-4o-mini or Claude 3.5 Haiku for this prompt — " +
            "they offer significantly lower costs for high-volume processing.",
          estimated_savings_percent: 60,
        });
      }

      // Find the cheapest model
      let cheapestModel: ModelId = "gpt-4o-mini";
      let cheapestCost = Infinity;
      for (const m of getAllModels()) {
        const tokens = countTokens(text, m);
        const cost = calculateCost(tokens, 0, m);
        if (cost.inputCost < cheapestCost) {
          cheapestCost = cost.inputCost;
          cheapestModel = m;
        }
      }

      // Determine if the current model is already the cheapest
      let bestModelRec: string;
      if (model === cheapestModel) {
        bestModelRec = `You're already using the most cost-effective model (${cheapestModel}) for this prompt.`;
      } else {
        bestModelRec = `Switch to ${cheapestModel} for approximately ${Math.round((1 - cheapestCost / calculateCost(countTokens(text, model), 0, model).inputCost) * 100)}% cost savings.`;
      }

      const result = {
        original_token_count: originalTokens,
        character_count: totalChars,
        suggested_improvements: improvements.length > 0 ? improvements : [
          {
            suggestion:
              "Your prompt is already well-optimized. No significant token savings identified.",
            estimated_savings_percent: 0,
          },
        ],
        best_model_recommendation: bestModelRec,
      };

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      console.error("[optimize_prompt] Error:", error);
      return {
        content: [
          {
            type: "text" as const,
            text: `Error optimizing prompt: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// -----------------------------------------------------------------------
// Tool 4: compare_models
// -----------------------------------------------------------------------

server.registerTool(
  "compare_models",
  {
    title: "Compare Models",
    description:
      "Compares estimated API costs across all supported AI models for " +
      "a given prompt text and expected output length. Results are sorted " +
      "from cheapest to most expensive. Supports USD and INR.",
    inputSchema: z.object({
      prompt: z
        .string()
        .min(1, "Prompt cannot be empty")
        .describe("The input prompt text to compare across models"),
      estimated_output_tokens: z
        .number()
        .int()
        .positive()
        .default(500)
        .describe("Expected number of output (completion) tokens"),
      currency: z
        .enum(["USD", "INR"])
        .optional()
        .default("USD")
        .describe("Currency for cost display: USD or INR"),
    }),
  },
  async (args) => {
    try {
      const currency = (args.currency ?? "USD") as Currency;
      const outputTokens = args.estimated_output_tokens;
      const text = args.prompt;

      console.error(
        `[compare_models] Comparing models for prompt_length=${text.length}, output_tokens=${outputTokens}`,
      );

      const comparisons = getAllModels()
        .map((model) => {
          const inputTokens = countTokens(text, model);
          const cost = calculateCost(inputTokens, outputTokens, model);
          return {
            model,
            provider: MODEL_PRICING[model].provider,
            input_tokens: inputTokens,
            output_tokens: outputTokens,
            input_cost: formatCost(cost.inputCost, currency),
            output_cost: formatCost(cost.outputCost, currency),
            total_cost: formatCost(cost.totalCost, currency),
            total_cost_raw: cost.totalCost,
            currency,
          };
        })
        .sort((a, b) => a.total_cost_raw - b.total_cost_raw);

      // Remove the raw sorting key from output
      const cleanComparisons = comparisons.map(
        ({ total_cost_raw, ...rest }) => rest,
      );

      const result = {
        prompt_character_count: text.length,
        estimated_output_tokens: outputTokens,
        currency,
        comparisons: cleanComparisons,
        summary: {
          cheapest: cleanComparisons[0].model,
          most_expensive: cleanComparisons[cleanComparisons.length - 1].model,
          savings_from_cheapest: cleanComparisons[cleanComparisons.length - 1].total_cost,
        },
      };

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      console.error("[compare_models] Error:", error);
      return {
        content: [
          {
            type: "text" as const,
            text: `Error comparing models: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// ---------------------------------------------------------------------------
// 3. Connect via Stdio Transport and Start
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  try {
    const transport = new StdioServerTransport();

    console.error(`Starting ${SERVER_NAME} v${SERVER_VERSION}...`);
    console.error("Registered tools:");
    console.error("  - count_tokens    : Count tokens in text for any AI model");
    console.error("  - estimate_cost   : Estimate API call cost");
    console.error("  - optimize_prompt : Analyze prompts for token savings");
    console.error("  - compare_models  : Compare costs across all models");

    await server.connect(transport);

    console.error(`${SERVER_NAME} is running and waiting for requests.`);
  } catch (error) {
    console.error(`Fatal error starting ${SERVER_NAME}:`, error);
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------
// 4. Execute
// ---------------------------------------------------------------------------

main();
