import { randomUUID } from "node:crypto";
import {
  DeepSeekModelProvider,
  ScriptedModelProvider,
  createBuiltinTools,
  loadMcpTools,
  MockMcpClient,
  type FunctionCall,
  type FunctionCallOutput,
  type ModelProvider,
  type Skill,
  type ToolRegistry
} from "agent-runtime";
import type { AgentEvent, AppConfig, RunTaskInput } from "../../shared/types.js";
import { ApprovalManager } from "./approval-manager.js";
import { TraceStore } from "./trace-store.js";
import { SkillService } from "./skill-service.js";
import { MemoryService } from "./memory-service.js";

type Emit = (event: AgentEvent) => void;

function parseJson(value: string) {
  try {
    return JSON.parse(value || "{}");
  } catch {
    return {};
  }
}

function toolResultText(result: unknown) {
  return JSON.stringify(result);
}

export class DesktopAgentRunner {
  constructor(
    private deps: {
      approval: ApprovalManager;
      trace: TraceStore;
      skills: SkillService;
      memory: MemoryService;
      emit: Emit;
    }
  ) {}

  private emit(event: AgentEvent) {
    this.deps.trace.add(event);
    this.deps.emit(event);
  }

  private createModel(config: AppConfig): ModelProvider {
    if (config.model.provider === "deepseek") {
      return new DeepSeekModelProvider({
        model: config.model.model,
        apiKey: config.model.apiKey || process.env.DEEPSEEK_API_KEY,
        baseURL: config.model.baseURL
      });
    }

    return new ScriptedModelProvider();
  }

  private async createTools() {
    const tools = createBuiltinTools();
    tools.registerMany(await loadMcpTools(new MockMcpClient()));
    return tools;
  }

  private async buildInstructions(skill?: Skill) {
    const memories = await this.deps.memory.list();
    return [
      "You are Agent Desk, a desktop AI agent. Use tools when useful. Do not invent tool results.",
      "Answer in Chinese by default unless the user asks otherwise.",
      skill?.instructions,
      memories.length
        ? `Relevant memory:\n${memories.slice(0, 6).map((item) => `- [${item.type}] ${item.content}`).join("\n")}`
        : undefined
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  async run(input: RunTaskInput, config: AppConfig) {
    const runId = randomUUID();
    const model = this.createModel(config);
    const allTools = await this.createTools();
    const skill = input.skill ? await this.deps.skills.get(input.skill) : undefined;
    const tools = skill?.allowedTools ? allTools.filterByNames(skill.allowedTools) : allTools;
    const instructions = await this.buildInstructions(skill);
    console.log("=== Agent Runner ===:::");
    this.emit({
      type: "run_start",
      runId,
      input: input.input,
      skill: skill?.name,
      at: new Date().toISOString()
    });

    let response = await this.callModel(runId, model, {
      instructions,
      input: input.input,
      tools
    });

    for (let step = 0; step < config.runtime.maxSteps; step++) {
      const calls = response.output.filter((item): item is FunctionCall => item.type === "function_call");
      if (!calls.length) {
        this.emit({
          type: "final",
          runId,
          output: response.outputText,
          at: new Date().toISOString()
        });
        return { runId };
      }

      const outputs: FunctionCallOutput[] = [];
      for (const call of calls) {
        outputs.push(await this.executeToolCall(runId, call, tools, config));
      }

      response = await this.callModel(runId, model, {
        instructions,
        previousResponseId: response.id,
        input: outputs,
        tools
      });
    }

    this.emit({
      type: "error",
      runId,
      message: "Agent exceeded max steps.",
      code: "MAX_STEPS",
      at: new Date().toISOString()
    });
    return { runId };
  }

  private async callModel(
    runId: string,
    model: ModelProvider,
    input: {
      instructions: string;
      input: string | FunctionCallOutput[];
      previousResponseId?: string;
      tools: ToolRegistry;
    }
  ) {
    this.emit({ type: "model_start", runId, at: new Date().toISOString() });
    const response = await model.createResponse({
      instructions: input.instructions,
      input: input.input,
      previousResponseId: input.previousResponseId,
      tools: input.tools.toModelTools()
    });
    this.emit({
      type: "model_end",
      runId,
      responseId: response.id,
      at: new Date().toISOString()
    });
    return response;
  }

  private async executeToolCall(
    runId: string,
    call: FunctionCall,
    tools: ToolRegistry,
    config: AppConfig
  ): Promise<FunctionCallOutput> {
    const started = Date.now();
    const args = parseJson(call.arguments);
    const tool = tools.get(call.name);
    const risk = tool?.risk ?? "medium";

    this.emit({
      type: "tool_call",
      runId,
      callId: call.call_id,
      name: call.name,
      args,
      risk,
      at: new Date().toISOString()
    });

    let result: unknown;
    try {
      if (!tool) throw new Error(`Unknown tool: ${call.name}`);

      if (tool.risk === "high" && config.security.requireApprovalForHighRisk) {
        const approvalId = randomUUID();
        const approvalEvent: Extract<AgentEvent, { type: "approval_required" }> = {
          type: "approval_required",
          runId,
          approvalId,
          callId: call.call_id,
          name: call.name,
          args,
          at: new Date().toISOString()
        };
        const approvalPromise = this.deps.approval.request(approvalEvent);
        this.emit(approvalEvent);
        const approved = await approvalPromise;
        if (!approved) {
          result = {
            error: true,
            code: "TOOL_REJECTED",
            message: `Tool call rejected: ${call.name}`
          };
        }
      }

      if (!result) {
        result = await tool.execute(args, { cwd: config.runtime.workspace });
      }
    } catch (error) {
      result = {
        error: true,
        code: "TOOL_FAILED",
        message: error instanceof Error ? error.message : String(error)
      };
    }

    this.emit({
      type: "tool_result",
      runId,
      callId: call.call_id,
      name: call.name,
      result,
      durationMs: Date.now() - started,
      at: new Date().toISOString()
    });

    return {
      type: "function_call_output",
      call_id: call.call_id,
      output: toolResultText(result)
    };
  }
}
