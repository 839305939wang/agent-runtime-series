import { printTitle } from "../shared/runtime.js";

export async function runChapter00Demo() {
  printTitle("第 0 章 Demo：最终目标结构");
  const modules = [
    "Model Client",
    "Agent Loop",
    "Tool Registry",
    "MCP Client",
    "Skill Loader",
    "Memory Store",
    "Approval System",
    "Trace Logger",
    "Error Recovery"
  ];
  console.log("一个完整 Agent Runtime 由这些模块组成：");
  for (const module of modules) console.log(`- ${module}`);
}
