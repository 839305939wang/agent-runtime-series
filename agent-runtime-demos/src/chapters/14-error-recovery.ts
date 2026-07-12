import { AgentRuntime, call, createBaseTools, printTitle, ScriptedModelProvider } from "../shared/runtime.js";

export async function runChapter14Demo() {
  printTitle("第 14 章 Demo：错误恢复");
  const model = new ScriptedModelProvider([
    [call("add_numbers", { a: "bad", b: 2 })],
    "参数错误会被包装成工具结果，模型可以据此修正或解释失败。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools: createBaseTools()
  });
  console.log(await agent.run("故意传入错误参数"));
}
