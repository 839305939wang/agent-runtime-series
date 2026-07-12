## 第 12 章：实现 CLI

### 12.1 CLI 目标

最终希望支持：

```bash
agent run "任务"
agent run --skill researcher "任务"
agent chat
agent tools list
agent skills list
agent memory add "内容"
agent memory list
```

### 12.2 创建 CLI

创建：

```txt
src/cli.ts
```

```ts
import "dotenv/config";
import { Command } from "commander";
import { OpenAIModelProvider } from "./model/openai-client.js";
import { ToolRegistry } from "./tools/tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./tools/builtins/math.js";
import { getCurrentTimeTool } from "./tools/builtins/time.js";
import { AgentRuntime } from "./core/agent-runtime.js";
import { SkillLoader } from "./skills/skill-loader.js";

const program = new Command();

function createRuntime() {
  const model = new OpenAIModelProvider({
    model: process.env.OPENAI_MODEL ?? "gpt-5.4"
  });

  const tools = new ToolRegistry();

  tools.registerMany([
    addNumbersTool,
    multiplyNumbersTool,
    getCurrentTimeTool
  ]);

  const agent = new AgentRuntime({
    model,
    tools,
    maxSteps: 10
  });

  return {
    agent,
    tools,
    skillLoader: new SkillLoader()
  };
}

program
  .name("agent")
  .description("A TypeScript Agent Runtime")
  .version("0.1.0");

program
  .command("run")
  .argument("<task>")
  .option("--skill <name>")
  .action(async (task, options) => {
    const { agent, skillLoader } = createRuntime();

    const skill = options.skill
      ? await skillLoader.load(options.skill)
      : undefined;

    const answer = await agent.run(task, { skill });

    console.log(answer);
  });

program
  .command("tools:list")
  .action(() => {
    const { tools } = createRuntime();

    for (const tool of tools.list()) {
      console.log(`${tool.name}: ${tool.description}`);
    }
  });

program
  .command("skills:list")
  .action(async () => {
    const { skillLoader } = createRuntime();

    const skills = await skillLoader.list();

    for (const skill of skills) {
      console.log(skill);
    }
  });

await program.parseAsync();
```

### 12.3 运行 CLI

```bash
npm run cli -- run "现在几点？"
npm run cli -- tools:list
npm run cli -- skills:list
npm run cli -- run --skill researcher "解释 agent runtime"
```

本章验收：

```txt
你可以通过命令行使用自己的 Agent Runtime。
```
