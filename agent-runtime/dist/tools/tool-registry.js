export class ToolRegistry {
    tools = new Map();
    register(tool) {
        if (this.tools.has(tool.name)) {
            throw new Error(`Tool already registered: ${tool.name}`);
        }
        this.tools.set(tool.name, tool);
    }
    registerMany(tools) {
        for (const tool of tools)
            this.register(tool);
    }
    list() {
        return Array.from(this.tools.values());
    }
    get(name) {
        return this.tools.get(name);
    }
    async execute(name, args, context) {
        const tool = this.get(name);
        if (!tool)
            throw new Error(`Unknown tool: ${name}`);
        return tool.execute(args, context);
    }
    toModelTools() {
        return this.list().map((tool) => ({
            type: "function",
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters
        }));
    }
    filterByNames(names) {
        const filtered = new ToolRegistry();
        for (const name of names) {
            const tool = this.get(name);
            if (tool)
                filtered.register(tool);
        }
        return filtered;
    }
}
