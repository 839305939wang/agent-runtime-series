export class McpService {
    servers = [
        {
            id: "docs",
            name: "Docs Server",
            enabled: true,
            status: "connected",
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-docs"],
            tools: ["mcp__search_docs", "mcp__get_doc", "mcp__list_collections"]
        },
        {
            id: "filesystem",
            name: "Filesystem",
            enabled: true,
            status: "connected",
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-filesystem"],
            tools: ["mcp__read_file", "mcp__list_directory", "mcp__search_files"]
        },
        {
            id: "database",
            name: "Database",
            enabled: false,
            status: "error",
            command: "npx",
            args: ["-y", "@modelcontextprotocol/server-postgres"],
            tools: []
        }
    ];
    async list() {
        return this.servers;
    }
    async update(server) {
        const index = this.servers.findIndex((item) => item.id === server.id);
        if (index >= 0)
            this.servers[index] = server;
        else
            this.servers.push(server);
        return this.servers;
    }
}
