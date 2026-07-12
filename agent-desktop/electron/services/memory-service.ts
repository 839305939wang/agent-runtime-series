import { randomUUID } from "node:crypto";
import type { AddMemoryInput } from "../../shared/types.js";
import type { MemoryItem } from "agent-runtime";

export class MemoryService {
  private memories: MemoryItem[] = [
    {
      id: randomUUID(),
      type: "user_preference",
      content: "用户喜欢中文回答",
      createdAt: new Date().toISOString()
    },
    {
      id: randomUUID(),
      type: "fact",
      content: "Agent Desk 使用 DeepSeek、Tool Calling、MCP、Skill、Memory 和 Trace。",
      createdAt: new Date().toISOString()
    }
  ];

  async list() {
    return [...this.memories].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async add(input: AddMemoryInput) {
    const item: MemoryItem = {
      id: randomUUID(),
      type: input.type,
      content: input.content,
      createdAt: new Date().toISOString()
    };
    this.memories.push(item);
    return item;
  }

  async delete(id: string) {
    this.memories = this.memories.filter((item) => item.id !== id);
  }
}
