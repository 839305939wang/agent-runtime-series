import { describe, expect, it } from "vitest";
import { ApprovalManager } from "../electron/services/approval-manager.js";
import { DesktopAgentRunner } from "../electron/services/desktop-agent-runner.js";
import { MemoryService } from "../electron/services/memory-service.js";
import { SkillService } from "../electron/services/skill-service.js";
import { TraceStore } from "../electron/services/trace-store.js";
function testConfig() {
    return {
        model: {
            provider: "scripted",
            apiKey: "",
            baseURL: "https://api.deepseek.com",
            model: "deepseek-chat",
            temperature: 0.3
        },
        runtime: {
            workspace: process.cwd(),
            maxSteps: 10,
            toolTimeoutMs: 15_000
        },
        security: {
            requireApprovalForHighRisk: true,
            allowFileWrite: false,
            allowShell: false
        }
    };
}
function createRunner(events) {
    const approval = new ApprovalManager();
    const trace = new TraceStore();
    const runner = new DesktopAgentRunner({
        approval,
        trace,
        skills: new SkillService(),
        memory: new MemoryService(),
        emit: (event) => {
            events.push(event);
            if (event.type === "approval_required") {
                approval.resolve(event.approvalId, false);
            }
        }
    });
    return { runner, trace };
}
describe("DesktopAgentRunner", () => {
    it("runs a scripted task and emits tool timeline events", async () => {
        const events = [];
        const { runner, trace } = createRunner(events);
        await runner.run({ input: "现在几点？顺便算一下 128 * 37", skill: "coder" }, testConfig());
        expect(events.some((event) => event.type === "run_start")).toBe(true);
        expect(events.some((event) => event.type === "tool_call" && event.name === "get_current_time")).toBe(true);
        expect(events.some((event) => event.type === "tool_call" && event.name === "multiply_numbers")).toBe(true);
        expect(events.some((event) => event.type === "final")).toBe(true);
        expect(trace.listRuns()[0]?.toolCalls).toBeGreaterThanOrEqual(2);
    });
    it("emits approval_required and rejects high risk tools by default in tests", async () => {
        const events = [];
        const { runner } = createRunner(events);
        await runner.run({ input: "删除 ./tmp/test.txt" }, testConfig());
        expect(events.some((event) => event.type === "approval_required")).toBe(true);
        expect(events.some((event) => event.type === "tool_result" &&
            typeof event.result === "object" &&
            event.result !== null &&
            "code" in event.result &&
            event.result.code === "TOOL_REJECTED")).toBe(true);
    });
});
