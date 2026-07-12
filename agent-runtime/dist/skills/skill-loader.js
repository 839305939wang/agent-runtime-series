import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
const skillConfigSchema = z.object({
    name: z.string(),
    description: z.string().optional(),
    allowedTools: z.array(z.string()).optional()
});
export class SkillLoader {
    rootDir;
    constructor(rootDir = path.resolve("skills")) {
        this.rootDir = rootDir;
    }
    async load(name) {
        const dir = path.resolve(this.rootDir, name);
        const instructions = await fs.readFile(path.join(dir, "SKILL.md"), "utf8");
        const configRaw = await fs.readFile(path.join(dir, "config.json"), "utf8");
        const config = skillConfigSchema.parse(JSON.parse(configRaw));
        return {
            ...config,
            instructions
        };
    }
    async list() {
        const entries = await fs.readdir(this.rootDir, { withFileTypes: true });
        return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
    }
}
