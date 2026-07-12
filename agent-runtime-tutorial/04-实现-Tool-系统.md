## 第 4 章：实现 Tool 系统

### 4.1 Tool 的基本结构

创建：

```txt
src/tools/tool.ts
```

```ts
export type ToolRisk = "low" | "medium" | "high";

export type Tool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  risk?: ToolRisk;
  execute: (args: unknown, context?: unknown) => Promise<unknown>;
};
```

### 4.2 实现 ToolRegistry

创建：

```txt
src/tools/tool-registry.ts
```

```ts
import { Tool } from "./tool.js";

export class ToolRegistry {
  private tools = new Map<string, Tool>();

  register(tool: Tool) {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, tool);
  }

  registerMany(tools: Tool[]) {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  list() {
    return Array.from(this.tools.values());
  }

  get(name: string) {
    return this.tools.get(name);
  }

  has(name: string) {
    return this.tools.has(name);
  }

  async execute(name: string, args: unknown, context?: unknown) {
    const tool = this.get(name);

    if (!tool) {
      throw new Error(`Unknown tool: ${name}`);
    }

    return tool.execute(args, context);
  }

  toOpenAITools() {
    return this.list().map((tool) => ({
      type: "function" as const,
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }));
  }

  filterByNames(names: string[]) {
    const next = new ToolRegistry();

    for (const name of names) {
      const tool = this.get(name);
      if (tool) next.register(tool);
    }

    return next;
  }
}
```

### 4.3 实现数学工具

创建：

```txt
src/tools/builtins/math.ts
```

```ts
import { z } from "zod";
import { Tool } from "../tool.js";

export const addNumbersTool: Tool = {
  name: "add_numbers",
  description: "Add two numbers.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {
      a: { type: "number" },
      b: { type: "number" }
    },
    required: ["a", "b"],
    additionalProperties: false
  },
  async execute(args) {
    const input = z.object({
      a: z.number(),
      b: z.number()
    }).parse(args);

    return {
      result: input.a + input.b
    };
  }
};

export const multiplyNumbersTool: Tool = {
  name: "multiply_numbers",
  description: "Multiply two numbers.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {
      a: { type: "number" },
      b: { type: "number" }
    },
    required: ["a", "b"],
    additionalProperties: false
  },
  async execute(args) {
    const input = z.object({
      a: z.number(),
      b: z.number()
    }).parse(args);

    return {
      result: input.a * input.b
    };
  }
};
```

### 4.4 实现时间工具

创建：

```txt
src/tools/builtins/time.ts
```

```ts
import { Tool } from "../tool.js";

export const getCurrentTimeTool: Tool = {
  name: "get_current_time",
  description: "Get the current local time as ISO string.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false
  },
  async execute() {
    return {
      now: new Date().toISOString()
    };
  }
};
```

### 4.5 测试 ToolRegistry

修改 `src/index.ts`：

```ts
import "dotenv/config";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";

const tools = new ToolRegistry();

tools.registerMany([
  addNumbersTool,
  multiplyNumbersTool,
  getCurrentTimeTool
]);

console.log(tools.toOpenAITools());

const result = await tools.execute("add_numbers", {
  a: 12,
  b: 30
});

console.log(result);
```

本章验收：

```txt
你可以注册工具。
你可以执行工具。
你可以把工具转换成模型可识别的 schema。
```
