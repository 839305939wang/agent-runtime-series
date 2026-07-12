import { createBaseTools, printTitle } from "../shared/runtime.js";

export async function runChapter04Demo() {
  printTitle("第 4 章 Demo：Tool 系统");
  const tools = createBaseTools();
  console.log("已注册工具：");
  for (const tool of tools.list()) console.log(`- ${tool.name}: ${tool.description}`);
  console.log("执行 add_numbers:", await tools.execute("add_numbers", { a: 12, b: 30 }));
}
