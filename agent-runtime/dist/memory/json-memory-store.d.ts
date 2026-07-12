import { MemoryItem, MemoryStore } from "./memory-store.js";
export declare class JsonMemoryStore implements MemoryStore {
    private filePath;
    constructor(filePath?: string);
    private readAll;
    private writeAll;
    add(input: Omit<MemoryItem, "id" | "createdAt">): Promise<MemoryItem>;
    listRecent(limit: number): Promise<MemoryItem[]>;
    search(query: string, limit?: number): Promise<MemoryItem[]>;
}
