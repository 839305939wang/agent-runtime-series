import { AgentRuntime, call, createBaseTools, MemoryTraceLogger, printTitle, ScriptedModelProvider } from "../shared/runtime.js";

export async function runChapter11Demo() {
  printTitle("第 11 章 Demo：Trace 日志");
  const trace = new MemoryTraceLogger();
  const model = new ScriptedModelProvider([
    [call("add_numbers", { a: 1, b: 2 })],
    "计算完成。"
  ]);
  const agent = new AgentRuntime({
    model,
    tools: createBaseTools(),
    trace
  });
  console.log(await agent.run("1 + 2 等于多少？"));
  console.log("Trace events:");
  for (const event of trace.events) console.log(event);
}
