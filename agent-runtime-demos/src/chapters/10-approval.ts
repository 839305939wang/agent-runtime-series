import { AgentRuntime, call, createBaseTools, DenyHighRiskApproval, printTitle, ScriptedModelProvider, Tool } from "../shared/runtime.js";

export async function runChapter10Demo() {
  printTitle("第 10 章 Demo：审批系统");
  const tools = createBaseTools();
  const deleteFileTool: Tool = {
    name: "delete_file",
    description: "Delete a file.",
    risk: "high",
    parameters: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false
    },
    async execute(args) {
      return { deleted: (args as { path: string }).path };
    }
  };
  tools.register(deleteFileTool);

  const model = new ScriptedModelProvider([
    [call("delete_file", { path: "./tmp/test.txt" })],
    "高风险工具被审批策略拒绝，Agent 应该解释拒绝原因并停止危险动作。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools,
    approval: new DenyHighRiskApproval()
  });
  console.log(await agent.run("删除 ./tmp/test.txt"));
}
