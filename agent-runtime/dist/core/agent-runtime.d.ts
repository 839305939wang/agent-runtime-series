import { ApprovalPolicy } from "../approval/approval-policy.js";
import { MemoryStore } from "../memory/memory-store.js";
import { ModelProvider } from "../model/model-provider.js";
import { Skill } from "../skills/skill.js";
import { ToolRegistry } from "../tools/tool-registry.js";
import { TraceLogger } from "./trace.js";
export type AgentRuntimeOptions = {
    model: ModelProvider;
    tools: ToolRegistry;
    cwd?: string;
    memory?: MemoryStore;
    approval?: ApprovalPolicy;
    trace?: TraceLogger;
    maxSteps?: number;
    maxSameToolCalls?: number;
    toolTimeoutMs?: number;
};
export declare class AgentRuntime {
    private options;
    constructor(options: AgentRuntimeOptions);
    run(input: string, runOptions?: {
        skill?: Skill;
    }): Promise<string>;
}
