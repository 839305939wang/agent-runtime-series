import { printTitle, Tool } from "../shared/runtime.js";

function mockMcpTools(): Tool[] {
  return [
    {
      name: "mcp__search_docs",
      description: "Mock MCP document search.",
      risk: "medium",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
        additionalProperties: false
      },
      async execute(args) {
        return { source: "mock-mcp", args, hits: ["Agent Runtime 教程", "MCP 工具适配"] };
      }
    }
  ];
}

export async function runChapter08Demo() {
  printTitle("第 8 章 Demo：MCP 工具适配");
  const tools = mockMcpTools();
  console.log("MCP 工具通常会被转换成 Runtime Tool：");
  for (const tool of tools) {
    console.log(`- ${tool.name}: ${tool.description}`);
    console.log(await tool.execute({ query: "agent runtime" }));
  }
}
