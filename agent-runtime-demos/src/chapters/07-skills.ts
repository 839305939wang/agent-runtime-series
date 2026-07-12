import { AgentRuntime, call, createBaseTools, InMemorySkillLoader, printTitle, ScriptedModelProvider } from "../shared/runtime.js";

export async function runChapter07Demo() {
  printTitle("第 7 章 Demo：Skill 系统");
  const skills = new InMemorySkillLoader({
    researcher: {
      name: "researcher",
      instructions: "You are a careful research agent. Separate facts from assumptions.",
      allowedTools: ["get_current_time"]
    }
  });
  const skill = await skills.load("researcher");
  const model = new ScriptedModelProvider([
    [call("get_current_time", {})],
    "已使用 researcher skill 限定的工具完成任务。"
  ]);
  const agent = new AgentRuntime({ model, tools: createBaseTools() });
  console.log(await agent.run("使用 researcher skill 查询时间", { skill }));
}
