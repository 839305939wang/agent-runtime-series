import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";

export type ToolRisk = "low" | "medium" | "high";

export type Tool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  risk: ToolRisk;
  execute: (args: unknown, context?: unknown) => Promise<unknown>;
};

export type FunctionCall = {
  type: "function_call";
  call_id: string;
  name: string;
  arguments: string;
};

export type FunctionCallOutput = {
  type: "function_call_output";
  call_id: string;
  output: string;
};

export type ModelResponse = {
  id: string;
  outputText: string;
  output: Array<FunctionCall | { type: "message"; text: string }>;
  raw?: unknown;
};

export interface ModelProvider {
  createResponse(input: {
    instructions?: string;
    input: string | FunctionCallOutput[];
    tools?: unknown[];
    previousResponseId?: string;
  }): Promise<ModelResponse>;
}

export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool) {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, tool);
  }

  registerMany(tools: Tool[]) {
    for (const tool of tools) this.register(tool);
  }

  list() {
    return Array.from(this.tools.values());
  }

  get(name: string) {
    return this.tools.get(name);
  }

  filterByNames(names: string[]) {
    const next = new ToolRegistry();
    for (const name of names) {
      const tool = this.get(name);
      if (tool) next.register(tool);
    }
    return next;
  }

  toOpenAITools() {
    return this.list().map((tool) => ({
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }));
  }

  async execute(name: string, args: unknown, context?: unknown) {
    const tool = this.get(name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    return tool.execute(args, context);
  }
}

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
    const input = args as { a: number; b: number };
    return { result: input.a + input.b };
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
    const input = args as { a: number; b: number };
    return { result: input.a * input.b };
  }
};

export const getCurrentTimeTool: Tool = {
  name: "get_current_time",
  description: "Get current ISO timestamp.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false
  },
  async execute() {
    return { now: new Date().toISOString() };
  }
};

export function createBaseTools() {
  const tools = new ToolRegistry();
  tools.registerMany([addNumbersTool, multiplyNumbersTool, getCurrentTimeTool]);
  return tools;
}

export class ScriptedModelProvider implements ModelProvider {
  private step = 0;

  constructor(
    private script: Array<FunctionCall[] | string>,
    private label = "scripted-model"
  ) {}

  async createResponse(): Promise<ModelResponse> {
    const item = this.script[this.step++] ?? "No more scripted steps.";
    const id = `${this.label}-${this.step}`;

    if (typeof item === "string") {
      return {
        id,
        outputText: item,
        output: [{ type: "message", text: item }]
      };
    }

    return {
      id,
      outputText: "",
      output: item
    };
  }
}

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

export class DeepSeekModelProvider implements ModelProvider {
  private client: OpenAI;
  private histories = new Map<string, ChatMessage[]>();

  constructor(
    private options: {
      model?: string;
      apiKey?: string;
      baseURL?: string;
    } = {}
  ) {
    const apiKey = options.apiKey ?? process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error("DEEPSEEK_API_KEY is required for DeepSeek demos.");
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: options.baseURL ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com"
    });
  }

  async createResponse(input: {
    instructions?: string;
    input: string | FunctionCallOutput[];
    tools?: unknown[];
    previousResponseId?: string;
  }): Promise<ModelResponse> {
    const messages: ChatMessage[] = input.previousResponseId
      ? [...(this.histories.get(input.previousResponseId) ?? [])]
      : [
          ...(input.instructions
            ? [{ role: "system" as const, content: input.instructions }]
            : []),
          { role: "user", content: String(input.input) }
        ];

    if (Array.isArray(input.input)) {
      messages.push(
        ...input.input.map((output) => ({
          role: "tool" as const,
          tool_call_id: output.call_id,
          content: output.output
        }))
      );
    }

    const completion = await this.client.chat.completions.create({
      model: this.options.model ?? process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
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
        type: "message" as const,
        text: message.content ?? ""
      });
    }

    this.histories.set(completion.id, [
      ...messages,
      {
        role: "assistant",
        content: message.content ?? null,
        tool_calls: message.tool_calls
      } as ChatMessage
    ]);

    return {
      id: completion.id,
      outputText: message.content ?? "",
      output,
      raw: completion
    };
  }
}

export function createDemoModel(script: Array<FunctionCall[] | string>, label?: string): ModelProvider {
  if (process.env.DEMO_MODEL_PROVIDER === "deepseek" && process.env.DEEPSEEK_API_KEY) {
    return new DeepSeekModelProvider();
  }

  return new ScriptedModelProvider(script, label);
}

export function call(name: string, args: unknown): FunctionCall {
  return {
    type: "function_call",
    call_id: randomUUID(),
    name,
    arguments: JSON.stringify(args)
  };
}

export type Skill = {
  name: string;
  instructions: string;
  allowedTools?: string[];
};

export class InMemorySkillLoader {
  constructor(private skills: Record<string, Skill>) {}

  async load(name: string) {
    const skill = this.skills[name];
    if (!skill) throw new Error(`Unknown skill: ${name}`);
    return skill;
  }

  async list() {
    return Object.keys(this.skills);
  }
}

export type MemoryItem = {
  id: string;
  type: "user_preference" | "fact" | "task_summary";
  content: string;
  createdAt: string;
};

export class InMemoryStore {
  private items: MemoryItem[] = [];

  async add(input: Omit<MemoryItem, "id" | "createdAt">) {
    const item: MemoryItem = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...input
    };
    this.items.push(item);
    return item;
  }

  async listRecent(limit: number) {
    return this.items.slice(-limit).reverse();
  }

  async search(query: string, limit = 5) {
    const q = query.toLowerCase();
    return this.items
      .filter((item) => item.content.toLowerCase().includes(q))
      .slice(0, limit);
  }
}

export type ApprovalPolicy = {
  approve(input: { tool: Tool; args: unknown }): Promise<boolean>;
};

export class DenyHighRiskApproval implements ApprovalPolicy {
  async approve(input: { tool: Tool }) {
    return input.tool.risk !== "high";
  }
}

export type TraceEvent =
  | { type: "run_start"; runId: string; input: string; at: string }
  | { type: "tool_call"; runId: string; name: string; args: unknown; at: string }
  | { type: "tool_result"; runId: string; name: string; result: unknown; at: string }
  | { type: "final"; runId: string; output: string; at: string };

export class MemoryTraceLogger {
  events: TraceEvent[] = [];

  async log(event: TraceEvent) {
    this.events.push(event);
  }
}

export function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return { error: true, message: "Invalid JSON arguments." };
  }
}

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

export class AgentRuntime {
  constructor(
    private options: {
      model: ModelProvider;
      tools: ToolRegistry;
      approval?: ApprovalPolicy;
      trace?: MemoryTraceLogger;
      maxSteps?: number;
      toolTimeoutMs?: number;
    }
  ) {}

  async run(input: string, options?: { skill?: Skill; memory?: InMemoryStore }) {
    const runId = randomUUID();
    const maxSteps = this.options.maxSteps ?? 10;
    const memory = options?.memory ? await options.memory.listRecent(5) : [];
    const toolRegistry = options?.skill?.allowedTools
      ? this.options.tools.filterByNames(options.skill.allowedTools)
      : this.options.tools;

    const instructions = [
      "You are a helpful agent runtime demo.",
      "Use tools when useful. Do not invent tool results.",
      options?.skill?.instructions,
      memory.length ? `Memory:\n${memory.map((m) => `- ${m.content}`).join("\n")}` : undefined
    ]
      .filter(Boolean)
      .join("\n\n");

    await this.options.trace?.log({
      type: "run_start",
      runId,
      input,
      at: new Date().toISOString()
    });

    let response = await this.options.model.createResponse({
      instructions,
      input,
      tools: toolRegistry.toOpenAITools()
    });

    for (let step = 0; step < maxSteps; step++) {
      const toolCalls = response.output.filter(
        (item): item is FunctionCall => item.type === "function_call"
      );

      if (!toolCalls.length) {
        await this.options.trace?.log({
          type: "final",
          runId,
          output: response.outputText,
          at: new Date().toISOString()
        });
        return response.outputText;
      }

      const toolOutputs: FunctionCallOutput[] = [];

      for (const toolCall of toolCalls) {
        const args = safeJsonParse(toolCall.arguments);
        const tool = toolRegistry.get(toolCall.name);
        let result: unknown;

        await this.options.trace?.log({
          type: "tool_call",
          runId,
          name: toolCall.name,
          args,
          at: new Date().toISOString()
        });

        try {
          if (!tool) throw new Error(`Unknown tool: ${toolCall.name}`);

          const approved = this.options.approval
            ? await this.options.approval.approve({ tool, args })
            : true;

          if (!approved) {
            result = { error: true, message: `Tool rejected: ${tool.name}` };
          } else {
            result = await withTimeout(
              tool.execute(args),
              this.options.toolTimeoutMs ?? 10_000,
              `Tool timed out: ${tool.name}`
            );
          }
        } catch (error) {
          result = {
            error: true,
            message: error instanceof Error ? error.message : String(error)
          };
        }

        await this.options.trace?.log({
          type: "tool_result",
          runId,
          name: toolCall.name,
          result,
          at: new Date().toISOString()
        });

        toolOutputs.push({
          type: "function_call_output",
          call_id: toolCall.call_id,
          output: JSON.stringify(result)
        });
      }

      response = await this.options.model.createResponse({
        instructions,
        previousResponseId: response.id,
        input: toolOutputs,
        tools: toolRegistry.toOpenAITools()
      });
    }

    throw new Error("Agent exceeded max steps.");
  }
}

export async function writeDemoFile(filePath: string, content: string) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf8");
}

export function printTitle(title: string) {
  console.log(`\n=== ${title} ===`);
}
