import { printTitle } from "../shared/runtime.js";

export async function runGuideDemo() {
  printTitle("导读：如何运行章节 Demo");
  console.log("运行单章：npm run demo -- 05");
  console.log("运行全部：npm run demo:all");
  console.log("每个 demo 都围绕一个章节主题，并复用 src/shared/runtime.ts。");
}
