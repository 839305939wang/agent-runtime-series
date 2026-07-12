## 第 5 章：实现 Agent Loop

### 5.1 Agent Loop 是整个系统的心脏

Agent Loop 需要处理两种模型输出：

```txt
最终自然语言回答
工具调用请求
```

如果模型返回工具调用，Runtime 需要：

```txt
解析参数
执行工具
得到结果
把结果作为 function_call_output 返回模型
继续下一轮
```

### 5.2 创建 AgentRuntime

创建：

```txt
src/core/agent-runtime.ts
```

```ts
import { ModelProvider } from "../model/model-provider.js";
import { ToolRegistry } from "../tools/tool-registry.js";

export type AgentRuntimeOptions = {
  model: ModelProvider;
  tools: ToolRegistry;
  maxSteps?: number;
};

export class AgentRuntime {
  private maxSteps: number;

  constructor(private options: AgentRuntimeOptions) {
    this.maxSteps = options.maxSteps ?? 10;
  }

  async run(input: string) {
    const instructions = [
      "You are a helpful agent.",
      "Use tools when they are useful.",
      "Do not invent tool results.",
      "When you have enough information, provide the final answer."
    ].join("\n");

    let response = await this.options.model.createResponse({
      instructions,
      input,
      tools: this.options.tools.toOpenAITools()
    });

    for (let step = 0; step < this.maxSteps; step++) {
      const raw = response.raw as any;

      const toolCalls = raw.output.filter(
        (item: any) => item.type === "function_call"
      );

      if (toolCalls.length === 0) {
        return response.outputText;
      }

      const toolOutputs = [];

      for (const call of toolCalls) {
        const args = call.arguments ? JSON.parse(call.arguments) : {};

        const result = await this.options.tools.execute(call.name, args);

        toolOutputs.push({
          type: "function_call_output" as const,
          call_id: call.call_id,
          output: JSON.stringify(result)
        });
      }

      response = await this.options.model.createResponse({
        previousResponseId: response.id,
        input: toolOutputs,
        tools: this.options.tools.toOpenAITools(),
        instructions
      });
    }

    throw new Error("Agent exceeded max steps.");
  }
}
```

### 5.3 测试 Agent Loop

修改 `src/index.ts`：

```ts
import "dotenv/config";
import { OpenAIModelProvider } from "./model/openai-client.js";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";
import { AgentRuntime } from "./core/agent-runtime.js";

const model = new OpenAIModelProvider({
  model: process.env.OPENAI_MODEL ?? "gpt-5.4"
});

const tools = new ToolRegistry();

tools.registerMany([
  addNumbersTool,
  multiplyNumbersTool,
  getCurrentTimeTool
]);

const agent = new AgentRuntime({
  model,
  tools,
  maxSteps: 10
});

const answer = await agent.run("现在几点？顺便算一下 128 * 37。");

console.log(answer);
```

本章验收：

```txt
模型能自动选择工具。
Runtime 能执行工具。
模型能基于工具结果生成最终回答。
```
