import fs from "node:fs/promises";
import path from "node:path";

export type TraceEvent =
  | { type: "run_start"; runId: string; input: string; skill?: string; at: string }
  | { type: "model_start"; runId: string; at: string }
  | { type: "model_end"; runId: string; responseId: string; at: string; result: string; output?: unknown }
  | { type: "tool_call"; runId: string; name: string; args: unknown; at: string }
  | { type: "tool_result"; runId: string; name: string; result: unknown; at: string }
  | { type: "error"; runId: string; error: string; at: string }
  | { type: "final"; runId: string; output: string; at: string };

export class TraceLogger {
  constructor(private dir = "traces") {}

  async log(event: TraceEvent) {
    await fs.mkdir(this.dir, { recursive: true });
    const date = new Date().toISOString().slice(0, 10);
    const file = path.join(this.dir, `${date}.jsonl`);
    await fs.appendFile(file, JSON.stringify(event) + "\n", "utf8");
  }

  async listFiles() {
    try {
      const entries = await fs.readdir(this.dir);
      return entries.filter((entry) => entry.endsWith(".jsonl")).sort();
    } catch {
      return [];
    }
  }

  async read(file: string) {
    const filePath = path.join(this.dir, file);
    return fs.readFile(filePath, "utf8");
  }
}
