## 第 13 章：实现 Chat 模式

### 13.1 Chat 和 Run 的区别

`run` 是一次性任务。

```txt
输入 -> 执行 -> 输出 -> 结束
```

`chat` 是多轮会话。

```txt
用户输入
Agent 输出
用户继续输入
Agent 继续输出
```

### 13.2 简单 Chat CLI

在 `src/cli.ts` 添加：

```ts
import readline from "node:readline/promises";

program
  .command("chat")
  .option("--skill <name>")
  .action(async (options) => {
    const { agent, skillLoader } = createRuntime();

    const skill = options.skill
      ? await skillLoader.load(options.skill)
      : undefined;

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log("Agent chat started. Type exit to quit.");

    while (true) {
      const input = await rl.question("> ");

      if (input.trim() === "exit") {
        break;
      }

      const answer = await agent.run(input, { skill });

      console.log(answer);
    }

    rl.close();
  });
```

这个版本每轮是独立任务，不保留完整上下文。

后续可以加入 session memory。

本章验收：

```txt
你可以进入交互式 Agent Chat。
```
