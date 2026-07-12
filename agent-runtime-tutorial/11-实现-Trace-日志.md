## 第 11 章：实现 Trace 日志

### 11.1 Trace 的意义

Agent 很难调试，因为它是动态决策的。

你必须记录：

```txt
用户输入
模型响应
工具调用
工具结果
错误
最终答案
耗时
```

### 11.2 定义 TraceEvent

创建：

```txt
src/core/trace.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";

export type TraceEvent =
  | { type: "run_start"; runId: string; input: string; at: string }
  | { type: "model_start"; runId: string; at: string }
  | { type: "model_end"; runId: string; responseId: string; at: string }
  | { type: "tool_call"; runId: string; name: string; args: unknown; at: string }
  | { type: "tool_result"; runId: string; name: string; result: unknown; at: string }
  | { type: "error"; runId: string; error: string; at: string }
  | { type: "final"; runId: string; output: string; at: string };

export class TraceLogger {
  constructor(private dir = "traces") {}

  async log(event: TraceEvent) {
    await fs.mkdir(this.dir, { recursive: true });

    const date = new Date().toISOString().slice(0, 10);
    const file = path.join(this.dir, `${date}.jsonl`);

    await fs.appendFile(file, JSON.stringify(event) + "\n", "utf8");
  }
}
```

### 11.3 在 AgentRuntime 中记录 Trace

运行开始：

```ts
await trace.log({
  type: "run_start",
  runId,
  input,
  at: new Date().toISOString()
});
```

工具调用前：

```ts
await trace.log({
  type: "tool_call",
  runId,
  name: call.name,
  args,
  at: new Date().toISOString()
});
```

最终回答：

```ts
await trace.log({
  type: "final",
  runId,
  output: response.outputText,
  at: new Date().toISOString()
});
```

本章验收：

```txt
每次运行都有 JSONL trace。
你可以复盘 Agent 的行为。
```
