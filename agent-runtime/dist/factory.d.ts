import { AgentRuntime } from "./core/agent-runtime.js";
import { TraceLogger } from "./core/trace.js";
import { JsonMemoryStore } from "./memory/json-memory-store.js";
import { SkillLoader } from "./skills/skill-loader.js";
export type RuntimeFactoryOptions = {
    provider?: "scripted" | "deepseek" | "openai";
    approval?: "auto" | "interactive" | "allow";
    cwd?: string;
};
export declare function createRuntime(options?: RuntimeFactoryOptions): Promise<{
    agent: AgentRuntime;
    tools: import("./index.js").ToolRegistry;
    memory: JsonMemoryStore;
    trace: TraceLogger;
    skillLoader: SkillLoader;
}>;
