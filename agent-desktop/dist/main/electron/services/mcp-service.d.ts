import type { McpServerConfig } from "../../shared/types.js";
export declare class McpService {
    private servers;
    list(): Promise<McpServerConfig[]>;
    update(server: McpServerConfig): Promise<McpServerConfig[]>;
}
