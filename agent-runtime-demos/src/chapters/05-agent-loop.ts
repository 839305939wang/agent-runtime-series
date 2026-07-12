import { AgentRuntime, call, createBaseTools, createDemoModel, printTitle } from "../shared/runtime.js";

export async function runChapter05Demo() {
  printTitle("第 5 章 Demo：Agent Loop");
  const model = createDemoModel([
    [call("get_current_time", {}), call("multiply_numbers", { a: 128, b: 37 })],
    "现在已经拿到时间和计算结果，可以生成最终答案。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools: createBaseTools()
  });
  console.log(await agent.run("现在几点？顺便算一下 128 * 37。"));
}
