import type { MemoryItem, Skill, ToolRisk } from "agent-runtime";
export type { MemoryItem };
export type ProviderName = "scripted" | "deepseek";
export type AppConfig = {
    model: {
        provider: ProviderName;
        apiKey: string;
        baseURL: string;
        model: string;
        temperature: number;
    };
    runtime: {
        workspace: string;
        maxSteps: number;
        toolTimeoutMs: number;
    };
    security: {
        requireApprovalForHighRisk: boolean;
        allowShell: boolean;
        allowFileWrite: boolean;
    };
};
export type RunTaskInput = {
    input: string;
    skill?: string;
};
export type AgentEvent = {
    type: "run_start";
    runId: string;
    input: string;
    skill?: string;
    at: string;
} | {
    type: "model_start";
    runId: string;
    at: string;
} | {
    type: "model_end";
    runId: string;
    responseId: string;
    at: string;
} | {
    type: "tool_call";
    runId: string;
    callId: string;
    name: string;
    args: unknown;
    risk: ToolRisk;
    at: string;
} | {
    type: "approval_required";
    runId: string;
    approvalId: string;
    callId: string;
    name: string;
    args: unknown;
    at: string;
} | {
    type: "tool_result";
    runId: string;
    callId: string;
    name: string;
    result: unknown;
    durationMs: number;
    at: string;
} | {
    type: "final";
    runId: string;
    output: string;
    at: string;
} | {
    type: "error";
    runId: string;
    message: string;
    code?: string;
    at: string;
};
export type ToolSummary = {
    name: string;
    description: string;
    risk: ToolRisk;
    source: "builtin" | "mcp";
    enabled: boolean;
};
export type McpServerConfig = {
    id: string;
    name: string;
    enabled: boolean;
    status: "connected" | "stopped" | "error";
    command: string;
    args: string[];
    tools: string[];
};
export type AddMemoryInput = {
    type: MemoryItem["type"];
    content: string;
};
export type SkillSummary = Skill & {
    path?: string;
};
export type TraceRunSummary = {
    runId: string;
    input: string;
    status: "running" | "success" | "error";
    startedAt: string;
    toolCalls: number;
};
export type ApproveToolCallInput = {
    approvalId: string;
    approved: boolean;
};
export type AgentApi = {
    runTask(input: RunTaskInput): Promise<{
        runId: string;
    }>;
    approveToolCall(input: ApproveToolCallInput): Promise<void>;
    onEvent(handler: (event: AgentEvent) => void): () => void;
    getConfig(): Promise<AppConfig>;
    updateConfig(input: Partial<AppConfig>): Promise<AppConfig>;
    listTools(): Promise<ToolSummary[]>;
    listSkills(): Promise<SkillSummary[]>;
    getSkill(name: string): Promise<SkillSummary>;
    saveSkill(skill: SkillSummary): Promise<SkillSummary>;
    listMemories(): Promise<MemoryItem[]>;
    addMemory(input: AddMemoryInput): Promise<MemoryItem>;
    deleteMemory(id: string): Promise<void>;
    listTraceRuns(): Promise<TraceRunSummary[]>;
    getTraceRun(runId: string): Promise<AgentEvent[]>;
    listMcpServers(): Promise<McpServerConfig[]>;
    updateMcpServer(server: McpServerConfig): Promise<McpServerConfig[]>;
};
declare global {
    interface Window {
        agent: AgentApi;
    }
}
