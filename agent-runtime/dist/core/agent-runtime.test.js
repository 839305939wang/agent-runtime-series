import { describe, expect, it } from "vitest";
import { AutoApprovalPolicy } from "../approval/approval-policy.js";
import { ScriptedModelProvider } from "../model/scripted-provider.js";
import { createBuiltinTools } from "../tools/builtins/index.js";
import { AgentRuntime } from "./agent-runtime.js";
describe("AgentRuntime", () => {
    it("runs a tool-calling loop with the scripted model", async () => {
        const agent = new AgentRuntime({
            model: new ScriptedModelProvider(),
            tools: createBuiltinTools(),
            approval: new AutoApprovalPolicy(),
            cwd: process.cwd()
        });
        const output = await agent.run("计算 2 * 3");
        expect(output).toContain("计算结果：6");
    });
});
