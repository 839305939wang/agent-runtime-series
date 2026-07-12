import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
export class JsonMemoryStore {
    filePath;
    constructor(filePath = ".agent-memory.json") {
        this.filePath = filePath;
    }
    async readAll() {
        try {
            const raw = await fs.readFile(this.filePath, "utf8");
            return JSON.parse(raw);
        }
        catch {
            return [];
        }
    }
    async writeAll(items) {
        await fs.mkdir(path.dirname(path.resolve(this.filePath)), { recursive: true });
        await fs.writeFile(this.filePath, JSON.stringify(items, null, 2), "utf8");
    }
    async add(input) {
        const items = await this.readAll();
        const item = {
            id: randomUUID(),
            createdAt: new Date().toISOString(),
            ...input
        };
        items.push(item);
        await this.writeAll(items);
        return item;
    }
    async listRecent(limit) {
        const items = await this.readAll();
        return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    }
    async search(query, limit = 5) {
        const items = await this.readAll();
        const q = query.toLowerCase();
        return items.filter((item) => item.content.toLowerCase().includes(q)).slice(0, limit);
    }
}
