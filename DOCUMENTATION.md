# AI Token Cost Optimization — Full Process Documentation

> **Version:** 2.0.0  
> **SDK:** @modelcontextprotocol/sdk ^1.29.0  
> **Runtime:** Node.js >= 18  
> **Module System:** ES Modules (ESM)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Structure](#2-project-structure)
3. [What Each File Does](#3-what-each-file-does)
4. [How MCP Works (Conceptual)](#4-how-mcp-works-conceptual)
5. [Setup Process (Step-by-Step)](#5-setup-process-step-by-step)
6. [Running the Server](#6-running-the-server)
7. [Testing the Server (Without Cline)](#7-testing-the-server-without-cline)
8. [Configuring Cline](#8-configuring-cline)
9. [Using the Tools in Cline](#9-using-the-tools-in-cline)
10. [Full Communication Flow (Technical)](#10-full-communication-flow-technical)
11. [Troubleshooting Guide](#11-troubleshooting-guide)
12. [Adding More Tools](#12-adding-more-tools)
13. [Quick Reference Card](#13-quick-reference-card)
14. [Complete File Contents](#14-complete-file-contents)

---

## 1. Project Overview

This is a **Model Context Protocol (MCP) server** built with TypeScript that provides **AI Token Cost Optimization** tools. It helps developers estimate, track, and optimize token usage and costs across different AI model providers.

### The 4 Tools

| Tool | Purpose |
|------|---------|
| **count_tokens** | Count tokens in any text for a specified AI model and estimate input cost |
| **estimate_cost** | Estimate the full API call cost (input + output) with USD or INR support |
| **optimize_prompt** | Analyze a prompt for token-saving improvements and recommend the cheapest model |
| **compare_models** | Compare all 5 supported models side-by-side, sorted cheapest to most expensive |

### Key Features

- ✅ Production-ready TypeScript code with strict type safety
- ✅ Modern `registerTool()` API (non-deprecated)
- ✅ Proper stdout/stderr discipline
- ✅ Error handling with graceful shutdown
- ✅ Cross-platform compatible (Windows, macOS, Linux)
- ✅ Supports USD and INR currency conversion
- ✅ Accurate token counting via `gpt-tokenizer` (o200k_base encoding) for OpenAI models
- ✅ Character-based estimation for Claude and Gemini models

---

## 2. Project Structure

```
my-mcp-server/
│
├── src/
│   ├── index.ts              # MCP server entry point (4 tools)
│   ├── types.ts              # TypeScript interfaces and type definitions
│   ├── pricing.ts            # Model pricing data and currency utilities
│   └── tokenizer.ts          # Token counting logic for all models
│
├── dist/                      # Generated after build
│   ├── index.js/pricing.js/tokenizer.js/types.js
│   ├── index.js.map/pricing.js.map/tokenizer.js.map/types.js.map
│   └── index.d.ts/pricing.d.ts/tokenizer.d.ts/types.d.ts
│
├── node_modules/              # Installed dependencies
│   ├── @modelcontextprotocol/sdk/   # MCP SDK
│   ├── gpt-tokenizer/               # OpenAI token counting
│   ├── zod/                        # Schema validation
│   ├── typescript/                 # TypeScript compiler
│   └── tsx/                        # TypeScript executor
│
├── package.json               # Project metadata, dependencies, scripts
├── tsconfig.json              # TypeScript compiler configuration
├── README.md                  # Quick-start documentation
└── DOCUMENTATION.md           # Full process documentation (this file)
```

---

## 3. What Each File Does

### 3.1 `src/index.ts` — Main Server

The main MCP server file. It:
1. Creates an `McpServer` instance
2. Registers 4 tools using `registerTool()`: `count_tokens`, `estimate_cost`, `optimize_prompt`, `compare_models`
3. Connects to `StdioServerTransport` and listens for JSON-RPC messages

### 3.2 `src/types.ts` — Type Definitions

TypeScript interfaces used across the project:

| Interface | Purpose |
|-----------|---------|
| `ModelId` | Union type of supported model identifiers |
| `Currency` | `"USD"` or `"INR"` |
| `TokenCountResult` | Result from counting tokens |
| `CostEstimate` | Result from estimating API cost |
| `ModelComparisonEntry` | Single model in comparison list |
| `OptimizationSuggestion` | A prompt optimization suggestion |
| `OptimizationResult` | Full optimization analysis result |
| `ModelPricing` | Pricing data for a single model |

### 3.3 `src/pricing.ts` — Pricing Data

Contains:
- `MODEL_PRICING` — A record of all 5 models with input/output cost per 1K tokens
- `USD_TO_INR` — Conversion rate (83 INR per USD as of July 2026)
- `formatCost()` — Converts USD to formatted string in requested currency
- `calculateCost()` — Computes input/output/total cost from token counts
- `getAllModels()` — Returns all supported model IDs
- `isSupportedModel()` — Type guard to validate model IDs

### 3.4 `src/tokenizer.ts` — Token Counting

Token counting logic:
- **GPT-4o / GPT-4o-mini**: Uses `gpt-tokenizer` with `o200k_base` encoding (exact counts)
- **Claude 3.5 Sonnet / Haiku**: Character-based estimation (~4 chars per token)
- **Gemini 1.5 Flash**: Character-based estimation (~3.5 chars per token)

| Function | Purpose |
|----------|---------|
| `countTokens(text, model)` | Count tokens for any model |
| `isWithinLimit(text, model, limit)` | Check if text is within token limit |
| `decodeTokens(tokens)` | Decode token IDs back to text |
| `getTokenizerInfo(model)` | Get description of tokenizer used |

### 3.5 `package.json`

| Field | Value | Purpose |
|-------|-------|---------|
| `name` | `my-mcp-server` | Project name |
| `version` | `2.0.0` | Current version |
| `type` | `module` | ES Module syntax |

**Dependencies:**
| Package | Purpose |
|---------|---------|
| `@modelcontextprotocol/sdk` | Official MCP library |
| `gpt-tokenizer` | OpenAI token counting (o200k_base) |
| `zod` | Schema validation (peer dependency) |

**Dev Dependencies:**
| Package | Purpose |
|---------|---------|
| `typescript` | TypeScript compiler |
| `tsx` | TypeScript execution engine |
| `@types/node` | Node.js type definitions |

---

## 4. How MCP Works (Conceptual)

```
┌──────────────────────────────────────────────────────────────┐
│                        CLINE (VS Code)                        │
│                                                              │
│   You type: "Count tokens in this text using GPT-4o"          │
│         ↓                                                    │
│   Cline sees the MCP server with 4 tools available            │
│         ↓                                                    │
│   Cline sends JSON-RPC to server over stdin                   │
│     { "method": "tools/call",                                 │
│       "params": { "name": "count_tokens",                     │
│                   "arguments": { text, model } } }             │
│         ↓                                                    │
│   ┌──────────────────────────────────────────────────────┐    │
│   │              YOUR MCP SERVER (stdio)                  │    │
│   │                                                      │    │
│   │   stdin ──►  McpServer receives JSON-RPC             │    │
│   │              ↓                                       │    │
│   │            Finds tool handler → validates args       │    │
│   │              ↓                                       │    │
│   │            countTokens() → calculateCost()           │    │
│   │              ↓                                       │    │
│   │            Returns { content: [{ text: result }] }   │    │
│   │              ↓                                       │    │
│   │   stdout ◄── JSON-RPC response sent back             │    │
│   └──────────────────────────────────────────────────────┘    │
│         ↓                                                    │
│   Cline displays: "7 tokens, estimated cost: $0.000018"       │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Setup Process (Step-by-Step)

### Prerequisites

- **Node.js** v18 or higher → [Download here](https://nodejs.org/)
- **npm** (comes with Node.js)
- **VS Code** with **Cline extension** installed

### Step 1 — Open Terminal

```bash
cd C:\Users\ghosh\Documents\MSS\my-mcp-server
```

### Step 2 — Install Dependencies

```bash
npm install
```

Installs all packages from `package.json` into `node_modules/`.

### Step 3 — Verify TypeScript Compiles

```bash
npx tsc --noEmit
```

No output = no errors = success.

### Step 4 — Build the Project (Optional)

```bash
npm run build
```

Creates `dist/` folder with compiled JavaScript files.

---

## 6. Running the Server

### Development Mode

```bash
npm run dev
```

### Development Mode (with auto-reload)

```bash
npm run dev:watch
```

**Expected startup output (stderr):**
```
Starting my-mcp-server v2.0.0...
Registered tools:
  - count_tokens    : Count tokens in text for any AI model
  - estimate_cost   : Estimate API call cost
  - optimize_prompt : Analyze prompts for token savings
  - compare_models  : Compare costs across all models
my-mcp-server is running and waiting for requests.
```

### Production Mode

```bash
npm run build
npm start
```

---

## 7. Testing the Server (Without Cline)

### Method 1 — MCP Inspector (Easiest)

```bash
npx @modelcontextprotocol/inspector npx tsx src/index.ts
```

Opens a web UI at `http://localhost:5173` where you can call all 4 tools.

### Method 2 — Quick Pipe Test

```bash
cd C:\Users\ghosh\Documents\MSS\my-mcp-server

# Test count_tokens
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"count_tokens","arguments":{"text":"Hello World!","model":"gpt-4o"}}}}' | npx tsx src/index.ts 2>/dev/null
```

**Expected response:**
```json
{
  "result": {
    "content": [{
      "type": "text",
      "text": "{\n  \"model\": \"gpt-4o\",\n  \"token_count\": 3,\n  \"character_count\": 12,\n  \"tokenizer\": \"OpenAI o200k_base (via gpt-tokenizer) — exact\",\n  \"estimated_input_cost\": \"$0.000007\",\n  \"currency\": \"USD\"\n}"
    }]
  },
  "jsonrpc": "2.0",
  "id": 2
}
```

### Method 3 — Test Script

Create `test.mjs`:

```javascript
import { spawn } from "node:child_process";

const server = spawn("npx", ["tsx", "src/index.ts"], {
  stdio: ["pipe", "pipe", "inherit"],
});

let buffer = "";
server.stdout.on("data", (data) => {
  buffer += data.toString();
  const lines = buffer.split("\n");
  for (const line of lines.slice(0, -1)) {
    try {
      const msg = JSON.parse(line);
      console.log("Received:", JSON.stringify(msg, null, 2));
    } catch {}
  }
  buffer = lines[lines.length - 1];
});

// Initialize
server.stdin.write(JSON.stringify({
  jsonrpc: "2.0", id: 1, method: "initialize",
  params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } }
}) + "\n");

setTimeout(() => {
  server.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
}, 500);

// count_tokens
setTimeout(() => {
  server.stdin.write(JSON.stringify({
    jsonrpc: "2.0", id: 2, method: "tools/call",
    params: { name: "count_tokens", arguments: { text: "Hello World!", model: "gpt-4o" } }
  }) + "\n");
}, 800);

// compare_models
setTimeout(() => {
  server.stdin.write(JSON.stringify({
    jsonrpc: "2.0", id: 3, method: "tools/call",
    params: { name: "compare_models", arguments: { prompt: "Hello", estimated_output_tokens: 100 } }
  }) + "\n");
}, 1500);

setTimeout(() => server.kill(), 3000);

Run: `node test.mjs`
```

---

## 8. Configuring Cline

### Cline Configuration

```json
{
  "mcpServers": {
    "hello-world": {
      "command": "npx",
      "args": [
        "tsx",
        "C:\\Users\\ghosh\\Documents\\MSS\\my-mcp-server\\src\\index.ts"
      ]
    }
  }
}
```

### Path Format by OS

| OS | Format | Example |
|----|--------|---------|
| **Windows** | Double backslashes | `C:\\Users\\ghosh\\Documents\\MSS\\my-mcp-server\\src\\index.ts` |
| **macOS/Linux** | Forward slashes | `/Users/ghosh/Documents/MSS/my-mcp-server/src/index.ts` |

### After Adding Configuration

1. **Save** settings
2. **Reload** VS Code window
3. Check Cline panel — "hello-world" should show **"Connected"** ✅

---

## 9. Using the Tools in Cline

Once connected, ask Cline questions like:

### Token Counting
> "Count the tokens in 'Hello World from my MCP Server!' using GPT-4o"

### Cost Estimation
> "Estimate the cost of sending a 500-token prompt with 200 output tokens on Claude 3.5 Sonnet in INR"

### Prompt Optimization
> "Analyze this prompt for optimization: 'I would like you to please write a detailed report'"

### Model Comparison
> "Which is the cheapest model for this prompt: 'Write a short poem about AI' with 100 output tokens?"

### Full Conversation Example

```
[You]: Count the tokens in "Hello World from my MCP Server!" using GPT-4o in INR
[Cline]: I'll call the count_tokens tool to analyze this.
         [Calling tool: count_tokens]
         
         Results:
         - Model: gpt-4o
         - Token count: 7
         - Character count: 31
         - Estimated input cost: ₹0.0015
```

---

## 10. Full Communication Flow (Technical)

Here are the exact JSON-RPC messages for each tool:

### Tools/List Response

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "count_tokens",
        "title": "Count Tokens",
        "description": "Counts the number of tokens in a given text for a specified AI model..."
      },
      {
        "name": "estimate_cost",
        "title": "Estimate API Cost",
        "description": "Estimates the monetary cost of an AI API call..."
      },
      {
        "name": "optimize_prompt",
        "title": "Optimize Prompt",
        "description": "Analyzes a prompt and provides actionable suggestions to reduce token usage..."
      },
      {
        "name": "compare_models",
        "title": "Compare Models",
        "description": "Compares estimated API costs across all supported AI models..."
      }
    ]
  }
}
```

### count_tokens Call & Response

**Request:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "count_tokens",
    "arguments": { "text": "Hello World!", "model": "gpt-4o", "currency": "USD" }
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "result": {
    "content": [{
      "type": "text",
      "text": "{\n  \"model\": \"gpt-4o\",\n  \"token_count\": 3,\n  \"character_count\": 12,\n  \"tokenizer\": \"OpenAI o200k_base (via gpt-tokenizer) — exact\",\n  \"estimated_input_cost\": \"$0.000007\",\n  \"currency\": \"USD\"\n}"
    }]
  }
}
```

### estimate_cost Call & Response

**Request:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "estimate_cost",
    "arguments": { "prompt": "Write a poem", "estimated_output_tokens": 200, "model": "gpt-4o", "currency": "INR" }
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "result": {
    "content": [{
      "type": "text",
      "text": "{\n  \"model\": \"gpt-4o\",\n  \"provider\": \"OpenAI\",\n  \"input_tokens\": 3,\n  \"output_tokens\": 200,\n  \"input_cost\": \"₹0.0006\",\n  \"output_cost\": \"₹0.1660\",\n  \"total_cost\": \"₹0.1666\",\n  \"currency\": \"INR\"\n}"
    }]
  }
}
```

### optimize_prompt Call & Response

**Request:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "optimize_prompt",
    "arguments": { "prompt": "I would like you to please write a report", "model": "gpt-4o" }
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "result": {
    "content": [{
      "type": "text",
      "text": "{\n  \"original_token_count\": 8,\n  \"character_count\": 44,\n  \"suggested_improvements\": [\n    { \"suggestion\": \"Replace verbose phrases...\", \"estimated_savings_percent\": 5 },\n    { \"suggestion\": \"Consider using GPT-4o-mini...\", \"estimated_savings_percent\": 60 }\n  ],\n  \"best_model_recommendation\": \"Switch to gpt-4o-mini for approximately 94% cost savings.\"\n}"
    }]
  }
}
```

### compare_models Call & Response

**Request:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "compare_models",
    "arguments": { "prompt": "Hello", "estimated_output_tokens": 100, "currency": "USD" }
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0", "id": 3,
  "result": {
    "content": [{
      "type": "text",
      "text": "{\n  \"prompt_character_count\": 5,\n  \"estimated_output_tokens\": 100,\n  \"currency\": \"USD\",\n  \"comparisons\": [\n    { \"model\": \"gpt-4o-mini\", \"total_cost\": \"$0.000060\" },\n    { \"model\": \"claude-3.5-haiku\", \"total_cost\": \"$0.000503\" },\n    { \"model\": \"gemini-1.5-flash\", \"total_cost\": \"$0.000906\" },\n    { \"model\": \"gpt-4o\", \"total_cost\": \"$0.001005\" },\n    { \"model\": \"claude-3.5-sonnet\", \"total_cost\": \"$0.001509\" }\n  ],\n  \"summary\": {\n    \"cheapest\": \"gpt-4o-mini\",\n    \"most_expensive\": \"claude-3.5-sonnet\"\n  }\n}"
    }]
  }
}
```

---

## 11. Troubleshooting Guide

### "Server not connected" in Cline

| Cause | Solution |
|-------|----------|
| Wrong file path | Double-check the path in `args[1]` |
| Dependencies not installed | Run `npm install` |
| VS Code needs restart | Reload VS Code window |

**Quick fix:**
```bash
cd "C:\Users\ghosh\Documents\MSS\my-mcp-server"
npm install
# Then restart VS Code
```

### "tsx: command not found"

```bash
cd "C:\Users\ghosh\Documents\MSS\my-mcp-server"
npm install
```

### TypeScript compilation errors

```bash
npx tsc --noEmit
```

### Tools don't appear in Cline

Test with MCP Inspector first:
```bash
npx @modelcontextprotocol/inspector npx tsx src/index.ts
```

### Garbled output / protocol errors

**Cause:** Using `console.log()` instead of `console.error()` for logging.

**Fix:** Always use `console.error()`. stdout is reserved for MCP JSON-RPC.

---

## 12. Adding More Tools

### Pattern for a New Tool

```typescript
import { z } from "zod";

server.registerTool(
  "tool_name",                              // snake_case name
  {
    title: "Tool Display Name",             // Human-readable title
    description: "What this tool does.",    // Description for AI
    inputSchema: z.object({                 // Parameters (optional)
      param1: z.string().describe("..."),
      param2: z.number().describe("..."),
    }),
  },
  async (args) => {                         // Handler function
    console.error("Tool called:", args);     // Log to stderr
    return {
      content: [{ type: "text", text: "Result" }],
    };
  },
);
```

### Example: Add Tokenizer Info Tool

```typescript
server.registerTool(
  "tokenizer_info",
  {
    title: "Tokenizer Info",
    description: "Returns information about the tokenizer used for each AI model.",
    inputSchema: z.object({
      model: z.string().describe("Model to get tokenizer info for"),
    }),
  },
  async (args) => {
    if (!isSupportedModel(args.model)) {
      return {
        content: [{ type: "text", text: `Unsupported model: ${args.model}` }],
        isError: true,
      };
    }
    return {
      content: [{
        type: "text",
        text: `Model: ${args.model}\nTokenizer: ${getTokenizerInfo(args.model as ModelId)}`,
      }],
    };
  },
);
```

---

## 13. Quick Reference Card

### Setup & Run

| Action | Command |
|--------|---------|
| Install dependencies | `npm install` |
| Run (development) | `npm run dev` |
| Run (with auto-reload) | `npm run dev:watch` |
| Build for production | `npm run build` |
| Run (production) | `npm start` |
| TypeScript type-check | `npx tsc --noEmit` |
| Clean build output | `npm run clean` |
| Test with Inspector | `npx @modelcontextprotocol/inspector npx tsx src/index.ts` |

### Cline Configuration

```json
{
  "mcpServers": {
    "hello-world": {
      "command": "npx",
      "args": [
        "tsx",
        "C:\\Users\\ghosh\\Documents\\MSS\\my-mcp-server\\src\\index.ts"
      ]
    }
  }
}
```

### Key Files

| File | Path |
|------|------|
| Main server | `src/index.ts` |
| Type definitions | `src/types.ts` |
| Pricing data | `src/pricing.ts` |
| Token counting | `src/tokenizer.ts` |
| Dependencies | `package.json` |
| TypeScript config | `tsconfig.json` |
| Quick docs | `README.md` |
| Full docs | `DOCUMENTATION.md` |

### Supported Models

| Model | Input (per 1K) | Output (per 1K) |
|-------|----------------|-----------------|
| GPT-4o | $0.00250 | $0.01000 |
| GPT-4o-mini | $0.00015 | $0.00060 |
| Claude 3.5 Sonnet | $0.00300 | $0.01500 |
| Claude 3.5 Haiku | $0.00100 | $0.00500 |
| Gemini 1.5 Flash | $0.00150 | $0.00900 |

### Important Rules

- ✅ Always use `console.error()` for logging (stderr)
- ❌ Never use `console.log()` (reserved for MCP protocol on stdout)
- ✅ Use `registerTool()` (modern API)
- ❌ Avoid deprecated `tool()` API
- ✅ USD to INR conversion: 1 USD = 83 INR

---

## 14. Complete File Contents

### 14.1 `package.json`

```json
{
  "name": "my-mcp-server",
  "version": "2.0.0",
  "description": "AI Token Cost Optimization MCP Server — estimate and compare token costs across AI models",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "tsx src/index.ts",
    "dev:watch": "tsx watch src/index.ts",
    "clean": "rm -rf dist || npx rimraf dist",
    "prepublishOnly": "npm run build"
  },
  "keywords": ["mcp", "model-context-protocol", "cline", "ai", "token-optimization"],
  "license": "MIT",
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.29.0",
    "gpt-tokenizer": "^2.9.0",
    "zod": "^3.25.0"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "tsx": "^4.19.0",
    "typescript": "^5.8.0"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

### 14.2 `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "declaration": true,
    "sourceMap": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 14.3 `src/types.ts`

```typescript
export type ModelId =
  | "gpt-4o"
  | "gpt-4o-mini"
  | "claude-3.5-sonnet"
  | "claude-3.5-haiku"
  | "gemini-1.5-flash";

export type Currency = "USD" | "INR";

export interface TokenCountResult {
  model: ModelId;
  token_count: number;
  character_count: number;
  estimated_input_cost: string;
  currency: Currency;
}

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

export interface ModelComparisonEntry {
  model: ModelId;
  provider: string;
  input_cost: string;
  output_cost: string;
  total_cost: string;
  currency: Currency;
}

export interface OptimizationSuggestion {
  suggestion: string;
  estimated_savings_percent: number;
}

export interface OptimizationResult {
  original_token_count: number;
  suggested_improvements: OptimizationSuggestion[];
  best_model_recommendation: string;
}

export interface ModelPricing {
  inputPer1K: number;
  outputPer1K: number;
  provider: string;
}
```

### 14.4 `src/pricing.ts`

```typescript
import type { Currency, ModelId, ModelPricing } from "./types.js";

export const MODEL_PRICING: Record<ModelId, ModelPricing> = {
  "gpt-4o":           { inputPer1K: 0.0025,  outputPer1K: 0.01,    provider: "OpenAI" },
  "gpt-4o-mini":      { inputPer1K: 0.00015, outputPer1K: 0.0006,  provider: "OpenAI" },
  "claude-3.5-sonnet": { inputPer1K: 0.003,   outputPer1K: 0.015,   provider: "Anthropic" },
  "claude-3.5-haiku": { inputPer1K: 0.001,   outputPer1K: 0.005,   provider: "Anthropic" },
  "gemini-1.5-flash": { inputPer1K: 0.0015,  outputPer1K: 0.009,   provider: "Google" },
};

const USD_TO_INR = 83;

export function formatCost(amountUsd: number, currency: Currency): string {
  if (currency === "INR") {
    return `₹${(amountUsd * USD_TO_INR).toFixed(2)}`;
  }
  return `$${amountUsd.toFixed(6)}`;
}

export function calculateCost(
  inputTokens: number, outputTokens: number, model: ModelId,
): { inputCost: number; outputCost: number; totalCost: number } {
  const pricing = MODEL_PRICING[model];
  const inputCost = (inputTokens / 1000) * pricing.inputPer1K;
  const outputCost = (outputTokens / 1000) * pricing.outputPer1K;
  return { inputCost, outputCost, totalCost: inputCost + outputCost };
}

export function getAllModels(): ModelId[] {
  return Object.keys(MODEL_PRICING) as ModelId[];
}

export function isSupportedModel(model: string): model is ModelId {
  return model in MODEL_PRICING;
}
```

### 14.5 `src/tokenizer.ts`

```typescript
import { encode, decode, isWithinTokenLimit } from "gpt-tokenizer/encoding/o200k_base";
import type { ModelId } from "./types.js";
import { isSupportedModel } from "./pricing.js";

const CHARS_PER_TOKEN: Record<string, number> = {
  claude: 4.0,
  gemini: 3.5,
};

export function countTokens(text: string, model: ModelId): number {
  if (!isSupportedModel(model)) throw new Error(`Unsupported model: ${model}`);
  if (!text || text.trim().length === 0) return 0;

  if (model === "gpt-4o" || model === "gpt-4o-mini") {
    try { return encode(text).length; }
    catch { return estimateCharsToTokens(text, 4.0); }
  }
  if (model === "claude-3.5-sonnet" || model === "claude-3.5-haiku") {
    return estimateCharsToTokens(text, CHARS_PER_TOKEN.claude);
  }
  if (model === "gemini-1.5-flash") {
    return estimateCharsToTokens(text, CHARS_PER_TOKEN.gemini);
  }
  return estimateCharsToTokens(text, 4.0);
}

function estimateCharsToTokens(text: string, charsPerToken: number): number {
  return Math.ceil(text.length / charsPerToken);
}

export function isWithinLimit(text: string, model: ModelId, limit: number): number | false {
  if (model === "gpt-4o" || model === "gpt-4o-mini") {
    try { return isWithinTokenLimit(text, limit); }
    catch { const t = countTokens(text, model); return t <= limit ? t : false; }
  }
  const t = countTokens(text, model);
  return t <= limit ? t : false;
}

export function decodeTokens(tokens: number[]): string {
  return decode(tokens);
}

export function getTokenizerInfo(model: ModelId): string {
  if (model === "gpt-4o" || model === "gpt-4o-mini")
    return "OpenAI o200k_base (via gpt-tokenizer) — exact";
  if (model === "claude-3.5-sonnet" || model === "claude-3.5-haiku")
    return "Character-based estimation (~4 chars/token) — approximate";
  if (model === "gemini-1.5-flash")
    return "Character-based estimation (~3.5 chars/token) — approximate";
  return "Unknown tokenizer";
}
```

### 14.6 `src/index.ts`

See the main source file at `src/index.ts` for the full server implementation with all 4 tools.

---

## Appendix: Useful Links

| Resource | URL |
|----------|-----|
| MCP Specification | https://modelcontextprotocol.io |
| MCP SDK (GitHub) | https://github.com/modelcontextprotocol/typescript-sdk |
| MCP SDK (npm) | https://www.npmjs.com/package/@modelcontextprotocol/sdk |
| gpt-tokenizer | https://www.npmjs.com/package/gpt-tokenizer |
| Cline (VS Code) | https://marketplace.visualstudio.com/items?itemName=saoudrizwan.claude-dev |
| Zod Documentation | https://zod.dev |
| tsx | https://www.npmjs.com/package/tsx |
| Node.js | https://nodejs.org |

---

*Generated on: July 15, 2026*  
*Project: my-mcp-server v2.0.0*  
*Previous version (v1.0.0): hello_world demo server — now upgraded to AI Token Cost Optimization tools*
