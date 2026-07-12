import { printTitle } from "../shared/runtime.js";

export async function runChapter12Demo() {
  printTitle("第 12 章 Demo：CLI 命令结构");
  const commands = [
    "agent run <task>",
    "agent run --skill researcher <task>",
    "agent tools:list",
    "agent skills:list",
    "agent memory:add <content>"
  ];
  for (const command of commands) console.log(command);
}
