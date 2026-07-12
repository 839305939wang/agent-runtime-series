import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MemoryItem, MemoryStore } from "./memory-store.js";

export class JsonMemoryStore implements MemoryStore {
  constructor(private filePath = ".agent-memory.json") {}

  private async readAll(): Promise<MemoryItem[]> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      return JSON.parse(raw) as MemoryItem[];
    } catch {
      return [];
    }
  }

  private async writeAll(items: MemoryItem[]) {
    await fs.mkdir(path.dirname(path.resolve(this.filePath)), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(items, null, 2), "utf8");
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
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  }

  async search(query: string, limit = 5) {
    const items = await this.readAll();
    const q = query.toLowerCase();
    return items.filter((item) => item.content.toLowerCase().includes(q)).slice(0, limit);
  }
}
