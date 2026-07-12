## 第 6 章：增强 Tool 执行安全性

### 6.1 为什么不能裸执行 Tool

模型可能会：

```txt
调用不存在的工具
生成错误 JSON
传错参数
反复调用同一个工具
调用危险工具
```

所以 Runtime 必须保护 Tool 执行。

### 6.2 实现安全 JSON 解析

创建：

```txt
src/core/errors.ts
```

```ts
export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public cause?: unknown
  ) {
    super(message);
  }
}

export function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new AgentError(
      "Invalid JSON arguments from model.",
      "INVALID_TOOL_ARGUMENTS",
      error
    );
  }
}
```

### 6.3 Tool 错误不要直接崩溃

更好的做法是：把工具错误作为结果返回给模型，让模型尝试修正。

修改 AgentRuntime 工具执行部分：

```ts
let result: unknown;

try {
  result = await this.options.tools.execute(call.name, args);
} catch (error) {
  result = {
    error: true,
    message: error instanceof Error ? error.message : String(error)
  };
}
```

### 6.4 增加工具超时

创建：

```txt
src/core/timeout.ts
```

```ts
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message = "Operation timed out"
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
```

执行工具时：

```ts
result = await withTimeout(
  this.options.tools.execute(call.name, args),
  15_000,
  `Tool ${call.name} timed out`
);
```

本章验收：

```txt
错误参数不会让程序直接崩。
工具失败会被反馈给模型。
工具执行有超时控制。
```
