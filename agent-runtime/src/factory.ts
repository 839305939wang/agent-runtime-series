import type readline from "node:readline/promises";
import path from "node:path";
import { AutoApprovalPolicy } from "./approval/approval-policy.js";
import { CliApprovalPolicy } from "./approval/cli-approval.js";
import { AgentRuntime } from "./core/agent-runtime.js";
import { TraceLogger } from "./core/trace.js";
import { JsonMemoryStore } from "./memory/json-memory-store.js";
import { loadMcpTools, MockMcpClient } from "./mcp/mcp-tool-adapter.js";
import { DeepSeekModelProvider } from "./model/deepseek-provider.js";
import { OpenAIModelProvider } from "./model/openai-provider.js";
import { ScriptedModelProvider } from "./model/scripted-provider.js";
import { SkillLoader } from "./skills/skill-loader.js";
import { createBuiltinTools } from "./tools/builtins/index.js";

export type RuntimeFactoryOptions = {
  provider?: "scripted" | "deepseek" | "openai";
  approval?: "auto" | "interactive" | "allow";
  cwd?: string;
  rl?: readline.Interface;
};

export async function createRuntime(options: RuntimeFactoryOptions = {}) {
  const cwd = options.cwd ?? process.cwd();
  const provider =
    options.provider ??
    (process.env.AGENT_MODEL_PROVIDER as "scripted" | "deepseek" | "openai" | undefined) ??
    "deepseek";
  const model =
    provider === "deepseek"
      ? new DeepSeekModelProvider({ model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat" })
      : provider === "openai"
        ? new OpenAIModelProvider({ model: process.env.OPENAI_MODEL ?? "gpt-5.4" })
        : new ScriptedModelProvider();

  const tools = createBuiltinTools();
  tools.registerMany(await loadMcpTools(new MockMcpClient()));

  const memory = new JsonMemoryStore(
    path.resolve(cwd, process.env.AGENT_MEMORY_FILE ?? ".agent-memory.json")
  );
  const trace = new TraceLogger(path.resolve(cwd, process.env.AGENT_TRACE_DIR ?? "traces"));
  const skillLoader = new SkillLoader(path.resolve(cwd, "skills"));
  const approval =
    options.approval === "interactive"
      ? new CliApprovalPolicy(options.rl)
      : new AutoApprovalPolicy(options.approval === "allow" ? "allow" : "deny-high-risk");

  const agent = new AgentRuntime({
    model,
    tools,
    memory,
    trace,
    approval,
    cwd,
    maxSteps: 10
  });

  return { agent, tools, memory, trace, skillLoader };
}
