## 第 8 章：接入 MCP

### 8.1 MCP 在 Runtime 中的位置

MCP server 提供工具。

你的 Runtime 作为 MCP client 连接它，然后把 MCP tool 包装成本地 Tool。

```txt
MCP Server
 ↓ listTools
Agent Runtime
 ↓ convert
ToolRegistry
 ↓
Model
```

### 8.2 连接 stdio MCP Server

创建：

```txt
src/mcp/mcp-client.ts
```

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

export async function connectStdioMcpServer(input: {
  command: string;
  args: string[];
}) {
  const transport = new StdioClientTransport({
    command: input.command,
    args: input.args
  });

  const client = new Client({
    name: "agent-runtime",
    version: "0.1.0"
  });

  await client.connect(transport);

  return client;
}
```

### 8.3 把 MCP Tool 适配成 Runtime Tool

创建：

```txt
src/mcp/mcp-tool-adapter.ts
```

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { Tool } from "../tools/tool.js";

export async function loadMcpTools(client: Client): Promise<Tool[]> {
  const result = await client.listTools();

  return result.tools.map((mcpTool) => {
    const name = `mcp__${mcpTool.name}`;

    return {
      name,
      description: mcpTool.description ?? `MCP tool ${mcpTool.name}`,
      parameters: mcpTool.inputSchema as Record<string, unknown>,
      risk: "medium",
      async execute(args: unknown) {
        return client.callTool({
          name: mcpTool.name,
          arguments: args as Record<string, unknown>
        });
      }
    };
  });
}
```

### 8.4 使用 MCP 工具

示例：

```ts
const mcpClient = await connectStdioMcpServer({
  command: "node",
  args: ["./some-mcp-server.js"]
});

const mcpTools = await loadMcpTools(mcpClient);

tools.registerMany(mcpTools);
```

### 8.5 命名空间很重要

建议所有 MCP 工具都加前缀：

```txt
mcp__read_file
mcp__search_docs
mcp__github_create_issue
```

这样可以避免和本地工具重名。

本章验收：

```txt
你的 Agent Runtime 可以连接 MCP server。
MCP 工具可以被模型调用。
MCP 工具结果可以回传给模型。
```
