import { printTitle } from "../shared/runtime.js";

export async function runChapter13Demo() {
  printTitle("第 13 章 Demo：Chat 模式");
  const messages = ["你好", "帮我算 2 + 3", "exit"];
  for (const message of messages) {
    console.log(`user> ${message}`);
    if (message === "exit") break;
    console.log("agent> 这是 chat loop 中的一轮响应。");
  }
}
