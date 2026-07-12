export type ToolRisk = "low" | "medium" | "high";
export type ToolContext = {
    cwd: string;
};
export type Tool = {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    risk: ToolRisk;
    execute: (args: unknown, context: ToolContext) => Promise<unknown>;
};
