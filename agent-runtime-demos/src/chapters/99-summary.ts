import { printTitle } from "../shared/runtime.js";

export async function runSummaryDemo() {
  printTitle("最后总结 Demo：Runtime 最小闭环");
  console.log("最小闭环：ModelProvider + ToolRegistry + AgentRuntime + SkillLoader + CLI");
  console.log("增强能力：MCP + Memory + Approval + Trace + Tests");
  console.log("学习重点：工具边界清楚、过程可追踪、失败可恢复、权限可审计。");
}
