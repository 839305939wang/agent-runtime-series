import { printTitle } from "../shared/runtime.js";

export async function runChapter02Demo() {
  printTitle("第 2 章 Demo：项目初始化结构");
  console.log("推荐命令：");
  console.log("mkdir agent-runtime && cd agent-runtime");
  console.log("npm init -y");
  console.log("npm i openai dotenv zod pino commander @modelcontextprotocol/sdk");
  console.log("npm i -D typescript tsx vitest @types/node");
}
