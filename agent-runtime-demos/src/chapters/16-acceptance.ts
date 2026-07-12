import { AgentRuntime, call, createBaseTools, createDemoModel, InMemoryStore, MemoryTraceLogger, printTitle } from "../shared/runtime.js";

export async function runChapter16Demo() {
  printTitle("第 16 章 Demo：最终验收任务");
  const memory = new InMemoryStore();
  await memory.add({ type: "user_preference", content: "用户喜欢中文回答" });

  const trace = new MemoryTraceLogger();
  const model = createDemoModel([
    [call("get_current_time", {}), call("multiply_numbers", { a: 128, b: 37 })],
    "验收通过：本地工具、Memory、Trace 和 Agent Loop 都完成了一次协作。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools: createBaseTools(),
    trace
  });
  console.log(await agent.run("执行最终验收", { memory }));
  console.log(`Trace 数量：${trace.events.length}`);
}
