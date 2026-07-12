import { describe, expect, it } from "vitest";
import { McpService } from "../electron/services/mcp-service.js";
import { MemoryService } from "../electron/services/memory-service.js";
import { SkillService } from "../electron/services/skill-service.js";
import { TraceStore } from "../electron/services/trace-store.js";
describe("desktop services", () => {
    it("manages memory items", async () => {
        const memory = new MemoryService();
        const item = await memory.add({ type: "fact", content: "Agent Desk test memory" });
        expect((await memory.list()).some((entry) => entry.id === item.id)).toBe(true);
        await memory.delete(item.id);
        expect((await memory.list()).some((entry) => entry.id === item.id)).toBe(false);
    });
    it("loads and saves skills", async () => {
        const skills = new SkillService();
        const coder = await skills.get("coder");
        await skills.save({ ...coder, description: "Updated" });
        expect((await skills.get("coder")).description).toBe("Updated");
    });
    it("lists MCP server fixtures", async () => {
        const mcp = new McpService();
        expect((await mcp.list()).some((server) => server.status === "connected")).toBe(true);
    });
    it("summarizes trace runs", () => {
        const trace = new TraceStore();
        trace.add({ type: "run_start", runId: "r1", input: "task", at: "2026-07-12T00:00:00.000Z" });
        trace.add({
            type: "tool_call",
            runId: "r1",
            callId: "c1",
            name: "get_current_time",
            args: {},
            risk: "low",
            at: "2026-07-12T00:00:01.000Z"
        });
        trace.add({ type: "final", runId: "r1", output: "done", at: "2026-07-12T00:00:02.000Z" });
        expect(trace.listRuns()[0]).toMatchObject({ runId: "r1", status: "success", toolCalls: 1 });
    });
});
