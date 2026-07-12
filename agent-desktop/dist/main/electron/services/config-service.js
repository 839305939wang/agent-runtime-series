import fs from "node:fs/promises";
import path from "node:path";
import { app } from "electron";
function defaultConfig() {
    return {
        model: {
            provider: "scripted",
            apiKey: process.env.DEEPSEEK_API_KEY ?? "",
            baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
            model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
            temperature: 0.3
        },
        runtime: {
            workspace: process.cwd(),
            maxSteps: 10,
            toolTimeoutMs: 15_000
        },
        security: {
            requireApprovalForHighRisk: true,
            allowShell: false,
            allowFileWrite: false
        }
    };
}
export class ConfigService {
    configPath;
    constructor(dataDir = app.getPath("userData")) {
        this.configPath = path.join(dataDir, "config.json");
    }
    async get() {
        try {
            const raw = await fs.readFile(this.configPath, "utf8");
            return { ...defaultConfig(), ...JSON.parse(raw) };
        }
        catch {
            return defaultConfig();
        }
    }
    async update(input) {
        const current = await this.get();
        const next = {
            ...current,
            ...input,
            model: { ...current.model, ...input.model },
            runtime: { ...current.runtime, ...input.runtime },
            security: { ...current.security, ...input.security }
        };
        await fs.mkdir(path.dirname(this.configPath), { recursive: true });
        await fs.writeFile(this.configPath, JSON.stringify(next, null, 2), "utf8");
        return next;
    }
}
