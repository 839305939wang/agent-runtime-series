import { printTitle } from "../shared/runtime.js";

export async function runChapter01Demo() {
  printTitle("第 1 章 Demo：核心概念");
  console.log("Model 负责决策，Runtime 负责执行，Tool 是可执行能力。");
  console.log("Agent Loop = 模型输出 tool call -> Runtime 执行 -> 结果回传模型。");
  console.log("Skill 描述如何做事，MCP 把外部服务包装成标准工具源。");
}
