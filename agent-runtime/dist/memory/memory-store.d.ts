export type MemoryType = "user_preference" | "fact" | "task_summary";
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
