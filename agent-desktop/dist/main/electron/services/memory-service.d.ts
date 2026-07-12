import type { AddMemoryInput } from "../../shared/types.js";
import type { MemoryItem } from "agent-runtime";
export declare class MemoryService {
    private memories;
    list(): Promise<MemoryItem[]>;
    add(input: AddMemoryInput): Promise<MemoryItem>;
    delete(id: string): Promise<void>;
}
