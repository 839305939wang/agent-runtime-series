# Agent Runtime 从零实现教程

本教程的目标是：你不只是“会用框架”，而是能自己用 TypeScript + Node.js 搭建一个完整可用的 Agent Runtime，具备：

```txt
模型推理
工具调用
MCP 接入
Skill 系统
Memory
审批
Trace
错误恢复
CLI
可扩展架构
```

---

## 第 0 章：你最终要做出什么

我们最终要实现一个可运行的 Agent Runtime。

它不是简单地调用一次大模型，而是一个能持续推理、调用工具、处理结果、继续决策的运行时系统。

最终结构如下：

```txt
User
 ↓
Agent Runtime
 ├─ Model Client
 ├─ Agent Loop
 ├─ Tool Registry
 ├─ MCP Client
 ├─ Skill Loader
 ├─ Memory Store
 ├─ Approval System
 ├─ Trace Logger
 └─ Error Recovery
 ↓
Final Answer / Action Result
```

你最后可以这样使用它：

```bash
agent run "现在几点？顺便帮我算一下 128 * 37"
agent run --skill researcher "总结这份技术文档"
agent chat
agent tools list
agent skills list
agent memory add "用户喜欢中文回答"
```

最终目录大概是：

```txt
agent-runtime/
  src/
    cli.ts
    index.ts

    core/
      agent-runtime.ts
      agent-context.ts
      agent-loop.ts
      trace.ts
      errors.ts

    model/
      openai-client.ts
      model-provider.ts

    tools/
      tool.ts
      tool-registry.ts
      builtins/
        math.ts
        time.ts
        file-read.ts

    mcp/
      mcp-client.ts
      mcp-tool-adapter.ts

    skills/
      skill.ts
      skill-loader.ts

    memory/
      memory-store.ts
      json-memory-store.ts

    approval/
      approval-policy.ts
      cli-approval.ts

  skills/
    researcher/
      SKILL.md
      config.json
    coder/
      SKILL.md
      config.json

  traces/
  package.json
  tsconfig.json
  .env
```

---

## 第 1 章：Agent Runtime 的核心概念

### 1.1 什么是 Agent

Agent 是一个可以根据目标自主选择行动的软件系统。

在大模型时代，一个 Agent 通常包括：

```txt
大模型
上下文
工具
记忆
执行循环
安全约束
```

普通聊天机器人是：

```txt
用户输入 -> 模型回答
```

Agent 是：

```txt
用户输入
 -> 模型分析
 -> 判断是否需要工具
 -> 调用工具
 -> 读取工具结果
 -> 再次推理
 -> 继续调用工具或给出最终答案
```

### 1.2 什么是 Runtime

Runtime 是真正负责执行的部分。

模型本身不能真的访问数据库、读文件、发请求、调用 API。模型只能说：

```json
{
  "tool": "get_weather",
  "arguments": {
    "city": "Shanghai"
  }
}
```

真正执行 `get_weather` 的，是你的 Agent Runtime。

所以：

```txt
Model = 决策者
Runtime = 执行者
Tool = 可执行能力
```

### 1.3 Tool 是什么

Tool 是暴露给模型调用的函数。

一个 Tool 至少包含：

```txt
name
description
parameters schema
execute function
risk level
```

例如：

```txt
name: add_numbers
description: Add two numbers
parameters: { a: number, b: number }
execute: 返回 a + b
```

### 1.4 Skill 是什么

Skill 是可复用的能力包。

它通常包含：

```txt
说明文档
任务策略
可用工具范围
示例
约束
领域知识
```

例如一个 `researcher` skill：

```txt
你是研究型 agent
优先验证事实
回答时标注不确定性
可以使用 search_docs、read_file 等工具
```

Skill 不等于 Tool。

```txt
Tool = 能做什么
Skill = 什么时候、如何、以什么风格做
```

### 1.5 MCP 是什么

MCP，全称 Model Context Protocol，是一种让外部服务把工具、资源、上下文暴露给 Agent 的协议。

你可以把 MCP 理解成：

```txt
外部工具服务器标准接口
```

例如：

```txt
GitHub MCP
FileSystem MCP
Database MCP
Browser MCP
Slack MCP
Notion MCP
```

Agent Runtime 可以连接 MCP server，把 MCP 工具转成模型可调用的 tools。

### 1.6 一个完整 Agent Loop

核心流程如下：

```txt
1. 用户输入任务
2. Runtime 加载 skill、memory、tool 列表
3. Runtime 请求模型
4. 模型返回自然语言或 tool call
5. 如果是 tool call，Runtime 执行工具
6. Runtime 把工具结果发回模型
7. 模型继续推理
8. 重复直到最终回答
```

伪代码：

```ts
while (step < maxSteps) {
  const response = await model.generate(context);

  if (response.hasToolCalls()) {
    const results = await executeTools(response.toolCalls);
    context.addToolResults(results);
    continue;
  }

  return response.finalText;
}
```

---

## 第 2 章：初始化 TypeScript + Node.js 项目

### 2.1 创建项目

```bash
mkdir agent-runtime
cd agent-runtime
npm init -y
```

### 2.2 安装依赖

```bash
npm i openai dotenv zod pino commander
npm i @modelcontextprotocol/sdk
npm i -D typescript tsx vitest @types/node
```

依赖说明：

```txt
openai：调用 OpenAI API
dotenv：加载环境变量
zod：运行时参数校验
pino：日志
commander：CLI 命令行
@modelcontextprotocol/sdk：MCP 客户端
typescript：TS 编译
tsx：直接运行 TS
vitest：测试
```

### 2.3 初始化 TypeScript

```bash
npx tsc --init
```

推荐 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

### 2.4 修改 package.json

```json
{
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "cli": "tsx src/cli.ts",
    "test": "vitest",
    "build": "tsc"
  }
}
```

### 2.5 配置 .env

```bash
OPENAI_API_KEY=你的_API_KEY
OPENAI_MODEL=gpt-5.4
```

---

## 第 3 章：实现模型调用层

### 3.1 为什么需要 ModelProvider

不要让业务代码直接散落调用 OpenAI SDK。

建议抽象一个模型层：

```txt
Agent Runtime
 ↓
ModelProvider
 ↓
OpenAI SDK
```

这样以后你要替换模型、加日志、加重试、加 mock 测试，都更容易。

### 3.2 定义模型接口

创建：

```txt
src/model/model-provider.ts
```

```ts
export type ModelTool = {
  type: "function";
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type ModelResponse = {
  id: string;
  outputText: string;
  raw: unknown;
};

export interface ModelProvider {
  createResponse(input: {
    instructions?: string;
    input: string | unknown[];
    tools?: unknown[];
    previousResponseId?: string;
  }): Promise<ModelResponse>;
}
```

### 3.3 实现 OpenAI Provider

创建：

```txt
src/model/openai-client.ts
```

```ts
import OpenAI from "openai";
import { ModelProvider, ModelResponse } from "./model-provider.js";

export class OpenAIModelProvider implements ModelProvider {
  private client: OpenAI;

  constructor(
    private options: {
      model: string;
    }
  ) {
    this.client = new OpenAI();
  }

  async createResponse(input: {
    instructions?: string;
    input: string | unknown[];
    tools?: unknown[];
    previousResponseId?: string;
  }): Promise<ModelResponse> {
    const response = await this.client.responses.create({
      model: this.options.model,
      instructions: input.instructions,
      input: input.input as any,
      tools: input.tools as any,
      previous_response_id: input.previousResponseId
    });

    return {
      id: response.id,
      outputText: response.output_text,
      raw: response
    };
  }
}
```

### 3.4 第一次测试模型调用

创建：

```txt
src/index.ts
```

```ts
import "dotenv/config";
import { OpenAIModelProvider } from "./model/openai-client.js";

const model = new OpenAIModelProvider({
  model: process.env.OPENAI_MODEL ?? "gpt-5.4"
});

const response = await model.createResponse({
  input: "用一句话解释 Agent Runtime 是什么。"
});

console.log(response.outputText);
```

运行：

```bash
npm run dev
```

本章验收：

```txt
你能成功调用模型。
你有独立的 ModelProvider 层。
```

---

## 第 4 章：实现 Tool 系统

### 4.1 Tool 的基本结构

创建：

```txt
src/tools/tool.ts
```

```ts
export type ToolRisk = "low" | "medium" | "high";

export type Tool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  risk?: ToolRisk;
  execute: (args: unknown, context?: unknown) => Promise<unknown>;
};
```

### 4.2 实现 ToolRegistry

创建：

```txt
src/tools/tool-registry.ts
```

```ts
import { Tool } from "./tool.js";

export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool) {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, tool);
  }

  registerMany(tools: Tool[]) {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  list() {
    return Array.from(this.tools.values());
  }

  get(name: string) {
    return this.tools.get(name);
  }

  has(name: string) {
    return this.tools.has(name);
  }

  async execute(name: string, args: unknown, context?: unknown) {
    const tool = this.get(name);

    if (!tool) {
      throw new Error(`Unknown tool: ${name}`);
    }

    return tool.execute(args, context);
  }

  toOpenAITools() {
    return this.list().map((tool) => ({
      type: "function" as const,
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }));
  }

  filterByNames(names: string[]) {
    const next = new ToolRegistry();

    for (const name of names) {
      const tool = this.get(name);
      if (tool) next.register(tool);
    }

    return next;
  }
}
```

### 4.3 实现数学工具

创建：

```txt
src/tools/builtins/math.ts
```

```ts
import { z } from "zod";
import { Tool } from "../tool.js";

export const addNumbersTool: Tool = {
  name: "add_numbers",
  description: "Add two numbers.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {
      a: { type: "number" },
      b: { type: "number" }
    },
    required: ["a", "b"],
    additionalProperties: false
  },
  async execute(args) {
    const input = z.object({
      a: z.number(),
      b: z.number()
    }).parse(args);

    return {
      result: input.a + input.b
    };
  }
};

export const multiplyNumbersTool: Tool = {
  name: "multiply_numbers",
  description: "Multiply two numbers.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {
      a: { type: "number" },
      b: { type: "number" }
    },
    required: ["a", "b"],
    additionalProperties: false
  },
  async execute(args) {
    const input = z.object({
      a: z.number(),
      b: z.number()
    }).parse(args);

    return {
      result: input.a * input.b
    };
  }
};
```

### 4.4 实现时间工具

创建：

```txt
src/tools/builtins/time.ts
```

```ts
import { Tool } from "../tool.js";

export const getCurrentTimeTool: Tool = {
  name: "get_current_time",
  description: "Get the current local time as ISO string.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false
  },
  async execute() {
    return {
      now: new Date().toISOString()
    };
  }
};
```

### 4.5 测试 ToolRegistry

修改 `src/index.ts`：

```ts
import "dotenv/config";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";

const tools = new ToolRegistry();

tools.registerMany([
  addNumbersTool,
  multiplyNumbersTool,
  getCurrentTimeTool
]);

console.log(tools.toOpenAITools());

const result = await tools.execute("add_numbers", {
  a: 12,
  b: 30
});

console.log(result);
```

本章验收：

```txt
你可以注册工具。
你可以执行工具。
你可以把工具转换成模型可识别的 schema。
```

---

## 第 5 章：实现 Agent Loop

### 5.1 Agent Loop 是整个系统的心脏

Agent Loop 需要处理两种模型输出：

```txt
最终自然语言回答
工具调用请求
```

如果模型返回工具调用，Runtime 需要：

```txt
解析参数
执行工具
得到结果
把结果作为 function_call_output 返回模型
继续下一轮
```

### 5.2 创建 AgentRuntime

创建：

```txt
src/core/agent-runtime.ts
```

```ts
import { ModelProvider } from "../model/model-provider.js";
import { ToolRegistry } from "../tools/tool-registry.js";

export type AgentRuntimeOptions = {
  model: ModelProvider;
  tools: ToolRegistry;
  maxSteps?: number;
};

export class AgentRuntime {
  private maxSteps: number;

  constructor(private options: AgentRuntimeOptions) {
    this.maxSteps = options.maxSteps ?? 10;
  }

  async run(input: string) {
    const instructions = [
      "You are a helpful agent.",
      "Use tools when they are useful.",
      "Do not invent tool results.",
      "When you have enough information, provide the final answer."
    ].join("\n");

    let response = await this.options.model.createResponse({
      instructions,
      input,
      tools: this.options.tools.toOpenAITools()
    });

    for (let step = 0; step < this.maxSteps; step++) {
      const raw = response.raw as any;

      const toolCalls = raw.output.filter(
        (item: any) => item.type === "function_call"
      );

      if (toolCalls.length === 0) {
        return response.outputText;
      }

      const toolOutputs = [];

      for (const call of toolCalls) {
        const args = call.arguments ? JSON.parse(call.arguments) : {};

        const result = await this.options.tools.execute(call.name, args);

        toolOutputs.push({
          type: "function_call_output" as const,
          call_id: call.call_id,
          output: JSON.stringify(result)
        });
      }

      response = await this.options.model.createResponse({
        previousResponseId: response.id,
        input: toolOutputs,
        tools: this.options.tools.toOpenAITools(),
        instructions
      });
    }

    throw new Error("Agent exceeded max steps.");
  }
}
```

### 5.3 测试 Agent Loop

修改 `src/index.ts`：

```ts
import "dotenv/config";
import { OpenAIModelProvider } from "./model/openai-client.js";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";
import { AgentRuntime } from "./core/agent-runtime.js";

const model = new OpenAIModelProvider({
  model: process.env.OPENAI_MODEL ?? "gpt-5.4"
});

const tools = new ToolRegistry();

tools.registerMany([
  addNumbersTool,
  multiplyNumbersTool,
  getCurrentTimeTool
]);

const agent = new AgentRuntime({
  model,
  tools,
  maxSteps: 10
});

const answer = await agent.run("现在几点？顺便算一下 128 * 37。");

console.log(answer);
```

本章验收：

```txt
模型能自动选择工具。
Runtime 能执行工具。
模型能基于工具结果生成最终回答。
```

---

## 第 6 章：增强 Tool 执行安全性

### 6.1 为什么不能裸执行 Tool

模型可能会：

```txt
调用不存在的工具
生成错误 JSON
传错参数
反复调用同一个工具
调用危险工具
```

所以 Runtime 必须保护 Tool 执行。

### 6.2 实现安全 JSON 解析

创建：

```txt
src/core/errors.ts
```

```ts
export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public cause?: unknown
  ) {
    super(message);
  }
}

export function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new AgentError(
      "Invalid JSON arguments from model.",
      "INVALID_TOOL_ARGUMENTS",
      error
    );
  }
}
```

### 6.3 Tool 错误不要直接崩溃

更好的做法是：把工具错误作为结果返回给模型，让模型尝试修正。

修改 AgentRuntime 工具执行部分：

```ts
let result: unknown;

try {
  result = await this.options.tools.execute(call.name, args);
} catch (error) {
  result = {
    error: true,
    message: error instanceof Error ? error.message : String(error)
  };
}
```

### 6.4 增加工具超时

创建：

```txt
src/core/timeout.ts
```

```ts
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message = "Operation timed out"
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
```

执行工具时：

```ts
result = await withTimeout(
  this.options.tools.execute(call.name, args),
  15_000,
  `Tool ${call.name} timed out`
);
```

本章验收：

```txt
错误参数不会让程序直接崩。
工具失败会被反馈给模型。
工具执行有超时控制。
```

---

## 第 7 章：实现 Skill 系统

### 7.1 Skill 的设计目标

Skill 是为了让 Agent 在不同任务场景下拥有不同策略。

例如：

```txt
researcher：事实核查、总结、引用来源
coder：读代码、改代码、运行测试
operator：调用系统工具、执行流程
writer：写作、润色、风格控制
```

### 7.2 Skill 文件结构

创建：

```txt
skills/researcher/SKILL.md
skills/researcher/config.json
```

`SKILL.md`：

```md
# Researcher Skill

You are a careful research agent.

Rules:
- Prefer using tools when facts need verification.
- Separate facts from assumptions.
- Mention uncertainty clearly.
- Keep the final answer concise and structured.
```

`config.json`：

```json
{
  "name": "researcher",
  "description": "Research and fact-checking skill",
  "allowedTools": [
    "get_current_time",
    "add_numbers",
    "multiply_numbers"
  ]
}
```

### 7.3 定义 Skill 类型

创建：

```txt
src/skills/skill.ts
```

```ts
export type Skill = {
  name: string;
  description?: string;
  instructions: string;
  allowedTools?: string[];
};
```

### 7.4 实现 SkillLoader

创建：

```txt
src/skills/skill-loader.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { Skill } from "./skill.js";

export class SkillLoader {
  constructor(private rootDir = "skills") {}

  async load(name: string): Promise<Skill> {
    const dir = path.resolve(this.rootDir, name);

    const instructions = await fs.readFile(
      path.join(dir, "SKILL.md"),
      "utf8"
    );

    const configRaw = await fs.readFile(
      path.join(dir, "config.json"),
      "utf8"
    );

    const config = JSON.parse(configRaw);

    return {
      ...config,
      instructions
    };
  }

  async list() {
    const root = path.resolve(this.rootDir);
    const entries = await fs.readdir(root, { withFileTypes: true });

    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  }
}
```

### 7.5 让 AgentRuntime 支持 Skill

修改 `AgentRuntime.run`：

```ts
import { Skill } from "../skills/skill.js";

async run(input: string, options?: { skill?: Skill }) {
  const instructions = [
    "You are a helpful agent.",
    "Use tools when they are useful.",
    "Do not invent tool results.",
    options?.skill?.instructions
  ]
    .filter(Boolean)
    .join("\n\n");

  const toolRegistry = options?.skill?.allowedTools
    ? this.options.tools.filterByNames(options.skill.allowedTools)
    : this.options.tools;

  // 后续使用 toolRegistry.toOpenAITools()
}
```

本章验收：

```txt
你可以通过 --skill researcher 改变 agent 的行为。
Skill 可以限制可用工具范围。
```

---

## 第 8 章：接入 MCP

### 8.1 MCP 在 Runtime 中的位置

MCP server 提供工具。

你的 Runtime 作为 MCP client 连接它，然后把 MCP tool 包装成本地 Tool。

```txt
MCP Server
 ↓ listTools
Agent Runtime
 ↓ convert
ToolRegistry
 ↓
Model
```

### 8.2 连接 stdio MCP Server

创建：

```txt
src/mcp/mcp-client.ts
```

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

export async function connectStdioMcpServer(input: {
  command: string;
  args: string[];
}) {
  const transport = new StdioClientTransport({
    command: input.command,
    args: input.args
  });

  const client = new Client({
    name: "agent-runtime",
    version: "0.1.0"
  });

  await client.connect(transport);

  return client;
}
```

### 8.3 把 MCP Tool 适配成 Runtime Tool

创建：

```txt
src/mcp/mcp-tool-adapter.ts
```

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { Tool } from "../tools/tool.js";

export async function loadMcpTools(client: Client): Promise<Tool[]> {
  const result = await client.listTools();

  return result.tools.map((mcpTool) => {
    const name = `mcp__${mcpTool.name}`;

    return {
      name,
      description: mcpTool.description ?? `MCP tool ${mcpTool.name}`,
      parameters: mcpTool.inputSchema as Record<string, unknown>,
      risk: "medium",
      async execute(args: unknown) {
        return client.callTool({
          name: mcpTool.name,
          arguments: args as Record<string, unknown>
        });
      }
    };
  });
}
```

### 8.4 使用 MCP 工具

示例：

```ts
const mcpClient = await connectStdioMcpServer({
  command: "node",
  args: ["./some-mcp-server.js"]
});

const mcpTools = await loadMcpTools(mcpClient);

tools.registerMany(mcpTools);
```

### 8.5 命名空间很重要

建议所有 MCP 工具都加前缀：

```txt
mcp__read_file
mcp__search_docs
mcp__github_create_issue
```

这样可以避免和本地工具重名。

本章验收：

```txt
你的 Agent Runtime 可以连接 MCP server。
MCP 工具可以被模型调用。
MCP 工具结果可以回传给模型。
```

---

## 第 9 章：实现 Memory

### 9.1 Memory 分两类

短期记忆：

```txt
当前任务里的对话
工具调用结果
中间推理状态
```

长期记忆：

```txt
用户偏好
项目事实
常用配置
历史任务摘要
```

### 9.2 定义 Memory 类型

创建：

```txt
src/memory/memory-store.ts
```

```ts
export type MemoryType =
  | "user_preference"
  | "fact"
  | "task_summary";

export type MemoryItem = {
  id: string;
  type: MemoryType;
  content: string;
  createdAt: string;
};

export interface MemoryStore {
  add(item: Omit<MemoryItem, "id" | "createdAt">): Promise<MemoryItem>;
  listRecent(limit: number): Promise<MemoryItem[]>;
  search(query: string, limit?: number): Promise<MemoryItem[]>;
}
```

### 9.3 JSON Memory Store

创建：

```txt
src/memory/json-memory-store.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MemoryItem, MemoryStore } from "./memory-store.js";

export class JsonMemoryStore implements MemoryStore {
  constructor(private filePath = ".agent-memory.json") {}

  private async readAll(): Promise<MemoryItem[]> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private async writeAll(items: MemoryItem[]) {
    await fs.writeFile(
      this.filePath,
      JSON.stringify(items, null, 2),
      "utf8"
    );
  }

  async add(input: Omit<MemoryItem, "id" | "createdAt">) {
    const items = await this.readAll();

    const item: MemoryItem = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...input
    };

    items.push(item);
    await this.writeAll(items);

    return item;
  }

  async listRecent(limit: number) {
    const items = await this.readAll();

    return items
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async search(query: string, limit = 5) {
    const items = await this.readAll();
    const q = query.toLowerCase();

    return items
      .filter((item) => item.content.toLowerCase().includes(q))
      .slice(0, limit);
  }
}
```

### 9.4 注入 Memory 到 Agent

在运行前：

```ts
const memories = await memory.listRecent(5);

const memoryText = memories
  .map((memory) => `- [${memory.type}] ${memory.content}`)
  .join("\n");

const instructions = `
You are a helpful agent.

Relevant memory:
${memoryText}
`;
```

本章验收：

```txt
Agent 能读取长期记忆。
Agent 可以根据记忆调整回答。
```

---

## 第 10 章：实现审批系统

### 10.1 为什么需要审批

危险工具不能自动执行。

例如：

```txt
删除文件
发送邮件
修改数据库
发起支付
提交代码
调用生产 API
```

### 10.2 定义 ApprovalPolicy

创建：

```txt
src/approval/approval-policy.ts
```

```ts
import { Tool } from "../tools/tool.js";

export interface ApprovalPolicy {
  approve(input: {
    tool: Tool;
    args: unknown;
  }): Promise<boolean>;
}
```

### 10.3 CLI 审批

创建：

```txt
src/approval/cli-approval.ts
```

```ts
import readline from "node:readline/promises";
import { ApprovalPolicy } from "./approval-policy.js";

export class CliApprovalPolicy implements ApprovalPolicy {
  async approve(input: { tool: any; args: unknown }) {
    if (input.tool.risk !== "high") {
      return true;
    }

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await rl.question(
      `Approve high-risk tool ${input.tool.name} with ${JSON.stringify(input.args)}? y/N `
    );

    rl.close();

    return answer.trim().toLowerCase() === "y";
  }
}
```

### 10.4 在 Tool 执行前加入审批

在 AgentRuntime 中：

```ts
const tool = toolRegistry.get(call.name);

if (!tool) {
  throw new Error(`Unknown tool: ${call.name}`);
}

if (this.options.approval) {
  const approved = await this.options.approval.approve({
    tool,
    args
  });

  if (!approved) {
    result = {
      error: true,
      message: `User rejected tool call: ${call.name}`
    };
  } else {
    result = await toolRegistry.execute(call.name, args);
  }
}
```

本章验收：

```txt
低风险工具自动执行。
高风险工具必须人工确认。
拒绝后模型能收到拒绝结果。
```

---

## 第 11 章：实现 Trace 日志

### 11.1 Trace 的意义

Agent 很难调试，因为它是动态决策的。

你必须记录：

```txt
用户输入
模型响应
工具调用
工具结果
错误
最终答案
耗时
```

### 11.2 定义 TraceEvent

创建：

```txt
src/core/trace.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";

export type TraceEvent =
  | { type: "run_start"; runId: string; input: string; at: string }
  | { type: "model_start"; runId: string; at: string }
  | { type: "model_end"; runId: string; responseId: string; at: string }
  | { type: "tool_call"; runId: string; name: string; args: unknown; at: string }
  | { type: "tool_result"; runId: string; name: string; result: unknown; at: string }
  | { type: "error"; runId: string; error: string; at: string }
  | { type: "final"; runId: string; output: string; at: string };

export class TraceLogger {
  constructor(private dir = "traces") {}

  async log(event: TraceEvent) {
    await fs.mkdir(this.dir, { recursive: true });

    const date = new Date().toISOString().slice(0, 10);
    const file = path.join(this.dir, `${date}.jsonl`);

    await fs.appendFile(file, JSON.stringify(event) + "\n", "utf8");
  }
}
```

### 11.3 在 AgentRuntime 中记录 Trace

运行开始：

```ts
await trace.log({
  type: "run_start",
  runId,
  input,
  at: new Date().toISOString()
});
```

工具调用前：

```ts
await trace.log({
  type: "tool_call",
  runId,
  name: call.name,
  args,
  at: new Date().toISOString()
});
```

最终回答：

```ts
await trace.log({
  type: "final",
  runId,
  output: response.outputText,
  at: new Date().toISOString()
});
```

本章验收：

```txt
每次运行都有 JSONL trace。
你可以复盘 Agent 的行为。
```

---

## 第 12 章：实现 CLI

### 12.1 CLI 目标

最终希望支持：

```bash
agent run "任务"
agent run --skill researcher "任务"
agent chat
agent tools list
agent skills list
agent memory add "内容"
agent memory list
```

### 12.2 创建 CLI

创建：

```txt
src/cli.ts
```

```ts
import "dotenv/config";
import { Command } from "commander";
import { OpenAIModelProvider } from "./model/openai-client.js";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";
import { AgentRuntime } from "./core/agent-runtime.js";
import { SkillLoader } from "./skills/skill-loader.js";

const program = new Command();

function createRuntime() {
  const model = new OpenAIModelProvider({
    model: process.env.OPENAI_MODEL ?? "gpt-5.4"
  });

  const tools = new ToolRegistry();

  tools.registerMany([
    addNumbersTool,
    multiplyNumbersTool,
    getCurrentTimeTool
  ]);

  const agent = new AgentRuntime({
    model,
    tools,
    maxSteps: 10
  });

  return {
    agent,
    tools,
    skillLoader: new SkillLoader()
  };
}

program
  .name("agent")
  .description("A TypeScript Agent Runtime")
  .version("0.1.0");

program
  .command("run")
  .argument("<task>")
  .option("--skill <name>")
  .action(async (task, options) => {
    const { agent, skillLoader } = createRuntime();

    const skill = options.skill
      ? await skillLoader.load(options.skill)
      : undefined;

    const answer = await agent.run(task, { skill });

    console.log(answer);
  });

program
  .command("tools:list")
  .action(() => {
    const { tools } = createRuntime();

    for (const tool of tools.list()) {
      console.log(`${tool.name}: ${tool.description}`);
    }
  });

program
  .command("skills:list")
  .action(async () => {
    const { skillLoader } = createRuntime();

    const skills = await skillLoader.list();

    for (const skill of skills) {
      console.log(skill);
    }
  });

await program.parseAsync();
```

### 12.3 运行 CLI

```bash
npm run cli -- run "现在几点？"
npm run cli -- tools:list
npm run cli -- skills:list
npm run cli -- run --skill researcher "解释 agent runtime"
```

本章验收：

```txt
你可以通过命令行使用自己的 Agent Runtime。
```

---

## 第 13 章：实现 Chat 模式

### 13.1 Chat 和 Run 的区别

`run` 是一次性任务。

```txt
输入 -> 执行 -> 输出 -> 结束
```

`chat` 是多轮会话。

```txt
用户输入
Agent 输出
用户继续输入
Agent 继续输出
```

### 13.2 简单 Chat CLI

在 `src/cli.ts` 添加：

```ts
import readline from "node:readline/promises";

program
  .command("chat")
  .option("--skill <name>")
  .action(async (options) => {
    const { agent, skillLoader } = createRuntime();

    const skill = options.skill
      ? await skillLoader.load(options.skill)
      : undefined;

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log("Agent chat started. Type exit to quit.");

    while (true) {
      const input = await rl.question("> ");

      if (input.trim() === "exit") {
        break;
      }

      const answer = await agent.run(input, { skill });

      console.log(answer);
    }

    rl.close();
  });
```

这个版本每轮是独立任务，不保留完整上下文。

后续可以加入 session memory。

本章验收：

```txt
你可以进入交互式 Agent Chat。
```

---

## 第 14 章：错误恢复策略

### 14.1 必须处理的错误

一个可用 Runtime 必须处理：

```txt
模型 API 超时
模型返回异常
工具不存在
工具参数 JSON 无效
工具参数 schema 校验失败
工具执行超时
MCP server 断开
模型循环调用工具
上下文太长
达到 maxSteps
用户拒绝审批
```

### 14.2 错误分级

建议分为：

```txt
recoverable：可恢复，反馈给模型
fatal：不可恢复，终止任务
user_rejected：用户拒绝，反馈给模型
timeout：可重试或反馈给模型
```

### 14.3 工具错误恢复

工具错误可以这样返回给模型：

```json
{
  "error": true,
  "code": "TOOL_FAILED",
  "message": "File not found"
}
```

不要默认直接 throw 到最外层。

### 14.4 防止无限循环

添加：

```txt
maxSteps
maxSameToolCalls
maxToolCallsTotal
```

简单实现：

```ts
const callCounter = new Map<string, number>();

const count = callCounter.get(call.name) ?? 0;

if (count >= 3) {
  result = {
    error: true,
    message: `Tool ${call.name} was called too many times. Try a different approach.`
  };
} else {
  callCounter.set(call.name, count + 1);
  result = await toolRegistry.execute(call.name, args);
}
```

本章验收：

```txt
Agent 不会因为一个工具失败就崩。
Agent 不会无限循环调用同一个工具。
```

---

## 第 15 章：测试你的 Runtime

### 15.1 测试 Tool

创建：

```txt
src/tools/builtins/math.test.ts
```

```ts
import { describe, expect, it } from "vitest";
import { addNumbersTool } from "./math.js";

describe("addNumbersTool", () => {
  it("adds two numbers", async () => {
    const result = await addNumbersTool.execute({
      a: 2,
      b: 3
    });

    expect(result).toEqual({
      result: 5
    });
  });
});
```

### 15.2 测试 ToolRegistry

```ts
import { describe, expect, it } from "vitest";
import { ToolRegistry } from "../tool-registry.js";
import { addNumbersTool } from "./math.js";

describe("ToolRegistry", () => {
  it("executes registered tool", async () => {
    const registry = new ToolRegistry();

    registry.register(addNumbersTool);

    const result = await registry.execute("add_numbers", {
      a: 1,
      b: 2
    });

    expect(result).toEqual({
      result: 3
    });
  });
});
```

### 15.3 测试 SkillLoader

```ts
import { describe, expect, it } from "vitest";
import { SkillLoader } from "./skill-loader.js";

describe("SkillLoader", () => {
  it("loads researcher skill", async () => {
    const loader = new SkillLoader();

    const skill = await loader.load("researcher");

    expect(skill.name).toBe("researcher");
    expect(skill.instructions).toContain("Researcher");
  });
});
```

本章验收：

```txt
核心模块可以独立测试。
Tool、Skill、Memory 不依赖真实模型也能测。
```

---

## 第 16 章：最终验收任务

当你完成以上章节后，用下面任务验收。

### 任务 1：本地工具调用

```bash
npm run cli -- run "现在几点？计算 128 * 37。"
```

期望：

```txt
调用 get_current_time
调用 multiply_numbers
输出最终答案
```

### 任务 2：Skill 行为

```bash
npm run cli -- run --skill researcher "解释一下 MCP 是什么"
```

期望：

```txt
回答更谨慎
结构更清楚
符合 researcher skill 的规则
```

### 任务 3：Memory

```bash
npm run cli -- memory:add "用户喜欢中文回答"
npm run cli -- run "解释 tool calling"
```

期望：

```txt
Agent 自动使用中文回答
```

### 任务 4：审批

创建一个高风险工具，比如：

```txt
delete_file
```

运行：

```bash
npm run cli -- run "删除 ./tmp/test.txt"
```

期望：

```txt
CLI 询问是否批准
拒绝后不执行
批准后才执行
```

### 任务 5：MCP

接入一个 MCP server，然后运行：

```bash
npm run cli -- run "调用 MCP 工具完成一个查询"
```

期望：

```txt
模型能看到 MCP 工具
Runtime 能转发 MCP 调用
结果能返回模型
```

---

## 第 17 章：进一步升级方向

当基础 Runtime 完成后，可以继续做这些增强。

### 17.1 多 Agent

```txt
Planner Agent：拆解任务
Research Agent：查资料
Coder Agent：写代码
Reviewer Agent：审查结果
```

### 17.2 Graph Runtime

当流程复杂后，可以把线性 loop 升级成图：

```txt
Start
 ↓
Plan
 ↓
Tool Use
 ↓
Review
 ↓
Need More Work?
 ├─ yes -> Tool Use
 └─ no -> Final
```

### 17.3 向量记忆

把 Memory 从关键词搜索升级成 embedding search：

```txt
Memory Item
 ↓
Embedding
 ↓
Vector DB
 ↓
Semantic Search
```

可以用：

```txt
SQLite + sqlite-vss
LanceDB
Qdrant
pgvector
```

### 17.4 Web UI

给 Runtime 加一个界面：

```txt
任务输入
执行步骤
工具调用记录
最终回答
Trace 查看器
Memory 管理
Skill 管理
```

### 17.5 Tool Marketplace

把 tools 做成插件系统：

```txt
tools/
  github/
  filesystem/
  browser/
  database/
  slack/
```

每个插件包含：

```txt
manifest.json
tools.ts
README.md
permissions.json
```

---

## 第 18 章：自定义模型接入

### 18.1 为什么要支持自定义模型

一个可用的 Agent Runtime 不应该和某一家模型 API 强绑定。

你可能会遇到这些需求：

```txt
使用 DeepSeek 降低成本
使用 OpenAI 获得更强工具调用能力
使用本地 Ollama / vLLM / LM Studio 做离线推理
使用公司内部模型网关
不同任务使用不同模型
测试环境使用 mock / scripted 模型
```

所以模型层最好只暴露统一接口：

```txt
AgentRuntime
 ↓
ModelProvider
 ↓
DeepSeek / OpenAI / Ollama / Local Gateway / Mock
```

Agent Runtime 不应该关心底层模型来自哪里。它只需要知道：

```txt
1. 怎么发请求
2. 怎么传 tools
3. 怎么识别 tool call
4. 怎么把 tool result 继续发回模型
5. 怎么拿最终文本
```

### 18.2 模型接入的核心接口

先定义统一的模型响应结构：

```ts
export type FunctionCall = {
  type: "function_call";
  call_id: string;
  name: string;
  arguments: string;
};

export type MessageOutput = {
  type: "message";
  text: string;
};

export type FunctionCallOutput = {
  type: "function_call_output";
  call_id: string;
  output: string;
};

export type ModelResponse = {
  id: string;
  outputText: string;
  output: Array<FunctionCall | MessageOutput>;
  raw?: unknown;
};

export type ModelCreateInput = {
  instructions?: string;
  input: string | FunctionCallOutput[];
  tools?: unknown[];
  previousResponseId?: string;
};

export interface ModelProvider {
  createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
```

这个接口是整个模型抽象的关键。

无论底层是 DeepSeek、OpenAI、Anthropic、Ollama，最后都要转换成 Runtime 能理解的 `ModelResponse`。

### 18.3 自定义模型接入需要解决什么

不同模型供应商通常差异在这些地方：

```txt
API endpoint 不同
鉴权方式不同
模型名不同
tools schema 格式不同
tool call 返回格式不同
多轮上下文方式不同
是否支持 previous_response_id 不同
是否支持并行工具调用不同
是否支持 reasoning 模型工具调用不同
```

因此自定义 Provider 要做两件事：

```txt
请求适配：把 Runtime 请求转成供应商 API 请求
响应适配：把供应商响应转成 Runtime 标准响应
```

### 18.4 DeepSeek 接入方式

DeepSeek API 兼容 OpenAI API 格式，可以用 OpenAI SDK 接入，只需要修改：

```txt
apiKey -> DEEPSEEK_API_KEY
baseURL -> https://api.deepseek.com
model -> deepseek-chat
```

安装：

```bash
npm i openai
```

环境变量：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek API Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

DeepSeek Provider 示例：

```ts
import OpenAI from "openai";
import {
  FunctionCallOutput,
  ModelCreateInput,
  ModelProvider,
  ModelResponse
} from "./model-provider.js";

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

function toDeepSeekTools(tools?: unknown[]) {
  return tools?.map((tool: any) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }
  }));
}

function toolOutputsToMessages(outputs: FunctionCallOutput[]): ChatMessage[] {
  return outputs.map((output) => ({
    role: "tool",
    tool_call_id: output.call_id,
    content: output.output
  }));
}

export class DeepSeekModelProvider implements ModelProvider {
  private client: OpenAI;
  private histories = new Map<string, ChatMessage[]>();

  constructor(
    private options: {
      model: string;
      apiKey?: string;
      baseURL?: string;
    }
  ) {
    this.client = new OpenAI({
      apiKey: options.apiKey ?? process.env.DEEPSEEK_API_KEY,
      baseURL:
        options.baseURL ??
        process.env.DEEPSEEK_BASE_URL ??
        "https://api.deepseek.com"
    });
  }

  async createResponse(input: ModelCreateInput): Promise<ModelResponse> {
    const messages: ChatMessage[] = input.previousResponseId
      ? [...(this.histories.get(input.previousResponseId) ?? [])]
      : [
          ...(input.instructions
            ? [{ role: "system" as const, content: input.instructions }]
            : []),
          { role: "user", content: String(input.input) }
        ];

    if (Array.isArray(input.input)) {
      messages.push(...toolOutputsToMessages(input.input));
    }

    const completion = await this.client.chat.completions.create({
      model: this.options.model,
      messages,
      tools: toDeepSeekTools(input.tools) as any,
      tool_choice: input.tools?.length ? "auto" : undefined
    });

    const message = completion.choices[0]?.message;
    if (!message) throw new Error("DeepSeek returned no message.");

    const output: ModelResponse["output"] =
      message.tool_calls?.map((toolCall: any) => ({
        type: "function_call" as const,
        call_id: toolCall.id,
        name: toolCall.function.name,
        arguments: toolCall.function.arguments || "{}"
      })) ?? [];

    if (!output.length) {
      output.push({
        type: "message",
        text: message.content ?? ""
      });
    }

    const history = [
      ...messages,
      {
        role: "assistant" as const,
        content: message.content ?? null,
        tool_calls: message.tool_calls
      }
    ];

    this.histories.set(completion.id, history as ChatMessage[]);

    return {
      id: completion.id,
      outputText: message.content ?? "",
      output,
      raw: completion
    };
  }
}
```

### 18.5 为什么 DeepSeek Provider 要自己维护 histories

OpenAI Responses API 可以使用：

```txt
previous_response_id
```

但很多 OpenAI-compatible Chat Completions API 不支持这个参数。

DeepSeek 的 OpenAI-compatible 接入通常使用 Chat Completions 风格：

```txt
messages: [
  system,
  user,
  assistant with tool_calls,
  tool result,
  assistant final answer
]
```

所以 Provider 内部要维护：

```ts
private histories = new Map<string, ChatMessage[]>();
```

当 Runtime 下一轮传入 `previousResponseId` 时，Provider 用它找到上一轮 messages，再追加 tool result。

这让 AgentRuntime 可以继续使用统一接口，不需要知道底层模型是否原生支持 `previous_response_id`。

### 18.6 自定义 OpenAI-Compatible Provider

很多模型服务都兼容 OpenAI Chat Completions，例如：

```txt
DeepSeek
Moonshot
Qwen API
OpenRouter
Together
硅基流动
公司内部模型网关
```

你可以抽象一个通用 Provider：

```ts
export class OpenAICompatibleChatProvider implements ModelProvider {
  private client: OpenAI;
  private histories = new Map<string, ChatMessage[]>();

  constructor(
    private options: {
      apiKey: string;
      baseURL: string;
      model: string;
    }
  ) {
    this.client = new OpenAI({
      apiKey: options.apiKey,
      baseURL: options.baseURL
    });
  }

  async createResponse(input: ModelCreateInput): Promise<ModelResponse> {
    // 和 DeepSeekModelProvider 的实现基本一致：
    // 1. Runtime tools -> OpenAI-compatible tools
    // 2. FunctionCallOutput -> role: "tool"
    // 3. tool_calls -> Runtime FunctionCall
    // 4. message.content -> outputText
    throw new Error("Implement provider adapter here.");
  }
}
```

这样接入新模型时只要改配置：

```bash
MODEL_BASE_URL=https://api.example.com/v1
MODEL_API_KEY=xxx
MODEL_NAME=provider-model-name
```

### 18.7 接入本地模型

本地模型常见方案：

```txt
Ollama
LM Studio
vLLM
llama.cpp server
LocalAI
```

如果本地服务提供 OpenAI-compatible API，接入方式和 DeepSeek 类似：

```bash
LOCAL_MODEL_BASE_URL=http://localhost:11434/v1
LOCAL_MODEL_API_KEY=ollama
LOCAL_MODEL_NAME=qwen2.5
```

Provider：

```ts
const provider = new OpenAICompatibleChatProvider({
  apiKey: process.env.LOCAL_MODEL_API_KEY ?? "ollama",
  baseURL: process.env.LOCAL_MODEL_BASE_URL ?? "http://localhost:11434/v1",
  model: process.env.LOCAL_MODEL_NAME ?? "qwen2.5"
});
```

注意：很多本地模型对 tool calling 支持不稳定。你需要准备降级策略：

```txt
优先：原生 tool calling
降级：要求模型输出 JSON action
再降级：只做普通问答，不启用工具
```

### 18.8 不支持 Tool Calling 的模型如何接入

有些模型不能输出标准 tool calls。

你可以让模型输出自定义 JSON：

```json
{
  "action": "tool_call",
  "tool": "add_numbers",
  "arguments": {
    "a": 1,
    "b": 2
  }
}
```

然后 Provider 或 AgentRuntime 解析这个 JSON，转换成标准 `FunctionCall`：

```ts
function parseJsonAction(text: string): FunctionCall | undefined {
  const parsed = JSON.parse(text);

  if (parsed.action !== "tool_call") return undefined;

  return {
    type: "function_call",
    call_id: crypto.randomUUID(),
    name: parsed.tool,
    arguments: JSON.stringify(parsed.arguments ?? {})
  };
}
```

这种方式兼容性强，但稳定性弱一些。你需要：

```txt
严格提示模型只能输出 JSON
用 zod 校验 action
JSON 解析失败时反馈错误
限制最大重试次数
记录 trace
```

### 18.9 Provider Factory

建议用一个工厂函数统一创建模型：

```ts
import { DeepSeekModelProvider } from "./deepseek-provider.js";
import { OpenAIModelProvider } from "./openai-provider.js";
import { ScriptedModelProvider } from "./scripted-provider.js";

export type ProviderName =
  | "deepseek"
  | "openai"
  | "scripted"
  | "local";

export function createModelProvider(name: ProviderName): ModelProvider {
  if (name === "deepseek") {
    return new DeepSeekModelProvider({
      model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat"
    });
  }

  if (name === "openai") {
    return new OpenAIModelProvider({
      model: process.env.OPENAI_MODEL ?? "gpt-5.4"
    });
  }

  if (name === "local") {
    return new OpenAICompatibleChatProvider({
      apiKey: process.env.LOCAL_MODEL_API_KEY ?? "local",
      baseURL: process.env.LOCAL_MODEL_BASE_URL ?? "http://localhost:11434/v1",
      model: process.env.LOCAL_MODEL_NAME ?? "qwen2.5"
    });
  }

  return new ScriptedModelProvider();
}
```

CLI 可以这样选择：

```bash
agent run --provider deepseek "现在几点？"
agent run --provider openai "现在几点？"
agent run --provider local "现在几点？"
agent run --provider scripted "现在几点？"
```

### 18.10 Provider 能力声明

不同模型能力不同。建议给 Provider 增加能力声明：

```ts
export type ModelCapabilities = {
  nativeToolCalling: boolean;
  parallelToolCalling: boolean;
  streaming: boolean;
  vision: boolean;
  jsonMode: boolean;
};

export interface ModelProvider {
  capabilities?: ModelCapabilities;

  createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
```

这样 Runtime 可以根据能力选择策略：

```txt
支持 nativeToolCalling -> 使用标准 tools
不支持 nativeToolCalling -> 使用 JSON action prompt
支持 parallelToolCalling -> 并行执行低风险工具
不支持 parallelToolCalling -> 顺序执行工具
支持 streaming -> CLI 实时输出
不支持 streaming -> 等完整响应
```

### 18.11 自定义模型接入验收清单

接入一个新模型后，用下面任务验证：

```txt
1. 普通问答能返回文本
2. 能看到 tools schema
3. 能主动调用 add_numbers
4. 能接收 function_call_output
5. 能基于工具结果生成最终答案
6. 工具参数 JSON 可解析
7. 工具调用失败后能继续回答
8. 多轮 tool call 不丢上下文
9. 高风险工具仍走审批
10. trace 能记录模型请求和工具调用
```

### 18.12 本章验收

本章完成后，你应该具备：

```txt
能接入 DeepSeek
能接入 OpenAI-compatible 模型
能接入本地模型服务
能为不支持 tool calling 的模型设计 JSON action 降级方案
能通过 Provider Factory 在 CLI 中切换模型
能用能力声明驱动 Runtime 策略
```

自定义模型接入的核心思想是：

```txt
Provider 负责适配模型差异
Runtime 只处理标准 ModelResponse
```

---

## 最后总结

你要掌握的不是某个框架的 API，而是 Agent Runtime 的基本构造：

```txt
1. ModelProvider：模型调用
2. ToolRegistry：工具注册与执行
3. AgentLoop：多轮推理与工具调用
4. SkillLoader：能力包加载
5. McpClient：外部工具接入
6. MemoryStore：长期记忆
7. ApprovalPolicy：风险控制
8. TraceLogger：可观测性
9. CLI：真正可使用
10. ErrorRecovery：稳定运行
11. CustomModelProvider：DeepSeek、本地模型和 OpenAI-compatible 模型接入
```

最小可用版本先做：

```txt
ModelProvider
ToolRegistry
AgentRuntime
SkillLoader
CLI
```

然后再加：

```txt
MCP
Memory
Approval
Trace
Tests
Custom Model Provider
```

这条路线比较稳。你不会一开始被 LangChain、LangGraph 这类框架的抽象淹没，也能真正理解一个 Agent 到底是怎么跑起来的。
