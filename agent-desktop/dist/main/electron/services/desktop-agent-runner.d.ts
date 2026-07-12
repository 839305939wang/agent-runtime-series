import type { AgentEvent, AppConfig, RunTaskInput } from "../../shared/types.js";
import { ApprovalManager } from "./approval-manager.js";
import { TraceStore } from "./trace-store.js";
import { SkillService } from "./skill-service.js";
import { MemoryService } from "./memory-service.js";
type Emit = (event: AgentEvent) => void;
export declare class DesktopAgentRunner {
    private deps;
    constructor(deps: {
        approval: ApprovalManager;
        trace: TraceStore;
        skills: SkillService;
        memory: MemoryService;
        emit: Emit;
    });
    private emit;
    private createModel;
    private createTools;
    private buildInstructions;
    run(input: RunTaskInput, config: AppConfig): Promise<{
        runId: `${string}-${string}-${string}-${string}-${string}`;
    }>;
    private callModel;
    private executeToolCall;
}
export {};
