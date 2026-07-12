import { addNumbersTool, printTitle, ToolRegistry } from "../shared/runtime.js";

export async function runChapter15Demo() {
  printTitle("第 15 章 Demo：测试你的 Runtime");
  const registry = new ToolRegistry();
  registry.register(addNumbersTool);
  const result = await registry.execute("add_numbers", { a: 2, b: 3 });
  const passed = JSON.stringify(result) === JSON.stringify({ result: 5 });
  console.log(`ToolRegistry 测试：${passed ? "PASS" : "FAIL"}`);
}
