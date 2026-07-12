import { InMemoryStore, printTitle } from "../shared/runtime.js";

export async function runChapter09Demo() {
  printTitle("第 9 章 Demo：Memory");
  const memory = new InMemoryStore();
  await memory.add({
    type: "user_preference",
    content: "用户喜欢中文回答"
  });
  await memory.add({
    type: "fact",
    content: "当前项目在学习 Agent Runtime"
  });
  console.log("最近记忆：", await memory.listRecent(5));
  console.log("搜索中文：", await memory.search("中文"));
}
