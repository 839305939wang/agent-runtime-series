import { Tool } from "../tools/tool.js";
export type McpToolDefinition = {
    name: string;
    description?: string;
    inputSchema: Record<string, unknown>;
};
export interface McpClientLike {
    listTools(): Promise<{
        tools: McpToolDefinition[];
    }>;
    callTool(input: {
        name: string;
        arguments: Record<string, unknown>;
    }): Promise<unknown>;
}
export declare function loadMcpTools(client: McpClientLike): Promise<Tool[]>;
export declare class MockMcpClient implements McpClientLike {
    listTools(): Promise<{
        tools: {
            name: string;
            description: string;
            inputSchema: {
                type: string;
                properties: {
                    query: {
                        type: string;
                    };
                };
                required: string[];
                additionalProperties: boolean;
            };
        }[];
    }>;
    callTool(input: {
        name: string;
        arguments: Record<string, unknown>;
    }): Promise<{
        query: unknown;
        hits: string[];
    }>;
}
