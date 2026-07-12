import { Tool, ToolContext } from "./tool.js";
export declare class ToolRegistry {
    private tools;
    register(tool: Tool): void;
    registerMany(tools: Tool[]): void;
    list(): Tool[];
    get(name: string): Tool | undefined;
    execute(name: string, args: unknown, context: ToolContext): Promise<unknown>;
    toModelTools(): {
        type: string;
        name: string;
        description: string;
        parameters: Record<string, unknown>;
    }[];
    filterByNames(names: string[]): ToolRegistry;
}
