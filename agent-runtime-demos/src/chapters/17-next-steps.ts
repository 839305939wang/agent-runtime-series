import { printTitle } from "../shared/runtime.js";

export async function runChapter17Demo() {
  printTitle("第 17 章 Demo：进一步升级方向");
  const upgrades = [
    "多 Agent：Planner / Researcher / Coder / Reviewer",
    "Graph Runtime：用状态图替代线性 loop",
    "向量记忆：embedding + vector DB",
    "Web UI：展示工具调用、Trace 和 Memory",
    "Tool Marketplace：插件化工具分发"
  ];
  for (const upgrade of upgrades) console.log(`- ${upgrade}`);
}
