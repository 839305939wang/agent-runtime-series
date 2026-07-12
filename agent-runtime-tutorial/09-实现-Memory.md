## 第 9 章：实现 Memory

### 9.1 Memory 分两类

短期记忆：

```txt
当前任务里的对话
工具调用结果
中间推理状态
```

长期记忆：

```txt
用户偏好
项目事实
常用配置
历史任务摘要
```

### 9.2 定义 Memory 类型

创建：

```txt
src/memory/memory-store.ts
```

```ts
export type MemoryType =
  | "user_preference"
  | "fact"
  | "task_summary";

export type MemoryItem = {
  id: string;
  type: MemoryType;
  content: string;
  createdAt: string;
};

export interface MemoryStore {
  add(item: Omit<MemoryItem, "id" | "createdAt">): Promise<MemoryItem>;
  listRecent(limit: number): Promise<MemoryItem[]>;
  search(query: string, limit?: number): Promise<MemoryItem[]>;
}
```

### 9.3 JSON Memory Store

创建：

```txt
src/memory/json-memory-store.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MemoryItem, MemoryStore } from "./memory-store.js";

export class JsonMemoryStore implements MemoryStore {
  constructor(private filePath = ".agent-memory.json") {}

  private async readAll(): Promise<MemoryItem[]> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private async writeAll(items: MemoryItem[]) {
    await fs.writeFile(
      this.filePath,
      JSON.stringify(items, null, 2),
      "utf8"
    );
  }

  async add(input: Omit<MemoryItem, "id" | "createdAt">) {
    const items = await this.readAll();

    const item: MemoryItem = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...input
    };

    items.push(item);
    await this.writeAll(items);

    return item;
  }

  async listRecent(limit: number) {
    const items = await this.readAll();

    return items
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async search(query: string, limit = 5) {
    const items = await this.readAll();
    const q = query.toLowerCase();

    return items
      .filter((item) => item.content.toLowerCase().includes(q))
      .slice(0, limit);
  }
}
```

### 9.4 注入 Memory 到 Agent

在运行前：

```ts
const memories = await memory.listRecent(5);

const memoryText = memories
  .map((memory) => `- [${memory.type}] ${memory.content}`)
  .join("\n");

const instructions = `
You are a helpful agent.

Relevant memory:
${memoryText}
`;
```

本章验收：

```txt
Agent 能读取长期记忆。
Agent 可以根据记忆调整回答。
```
