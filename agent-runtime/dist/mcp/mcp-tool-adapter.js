export async function loadMcpTools(client) {
    const result = await client.listTools();
    return result.tools.map((mcpTool) => ({
        name: `mcp__${mcpTool.name}`,
        description: mcpTool.description ?? `MCP tool ${mcpTool.name}`,
        parameters: mcpTool.inputSchema,
        risk: "medium",
        async execute(args) {
            return client.callTool({
                name: mcpTool.name,
                arguments: args
            });
        }
    }));
}
export class MockMcpClient {
    async listTools() {
        return {
            tools: [
                {
                    name: "search_docs",
                    description: "Search local tutorial-like documents.",
                    inputSchema: {
                        type: "object",
                        properties: {
                            query: { type: "string" }
                        },
                        required: ["query"],
                        additionalProperties: false
                    }
                }
            ]
        };
    }
    async callTool(input) {
        if (input.name !== "search_docs") {
            throw new Error(`Unknown mock MCP tool: ${input.name}`);
        }
        return {
            query: input.arguments.query,
            hits: [
                "Agent Runtime = 模型推理循环 + 工具执行系统 + 上下文管理系统",
                "MCP 可以把外部服务暴露为标准工具",
                "Skill 负责描述如何执行某类任务"
            ]
        };
    }
}
