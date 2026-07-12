import fs from "node:fs/promises";
import path from "node:path";
export class TraceLogger {
    dir;
    constructor(dir = "traces") {
        this.dir = dir;
    }
    async log(event) {
        await fs.mkdir(this.dir, { recursive: true });
        const date = new Date().toISOString().slice(0, 10);
        const file = path.join(this.dir, `${date}.jsonl`);
        await fs.appendFile(file, JSON.stringify(event) + "\n", "utf8");
    }
    async listFiles() {
        try {
            const entries = await fs.readdir(this.dir);
            return entries.filter((entry) => entry.endsWith(".jsonl")).sort();
        }
        catch {
            return [];
        }
    }
    async read(file) {
        const filePath = path.join(this.dir, file);
        return fs.readFile(filePath, "utf8");
    }
}
