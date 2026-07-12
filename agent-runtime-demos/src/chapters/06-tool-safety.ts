import { AgentRuntime, call, createBaseTools, printTitle, ScriptedModelProvider } from "../shared/runtime.js";

export async function runChapter06Demo() {
  printTitle("第 6 章 Demo：Tool 执行安全性");
  const model = new ScriptedModelProvider([
    [call("not_exists", { value: 1 })],
    "工具不存在时，Runtime 把错误作为工具结果返回，而不是让进程崩溃。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools: createBaseTools()
  });
  console.log(await agent.run("调用一个不存在的工具"));
}
