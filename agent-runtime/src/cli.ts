#!/usr/bin/env node
import "dotenv/config";
import readline from "node:readline/promises";
import { Command } from "commander";
import { createRuntime } from "./factory.js";

const program = new Command();

program.name("agent").description("A complete TypeScript Agent Runtime").version("0.1.0");

program
  .command("run")
  .argument("<task>")
  .option("--skill <name>", "Skill name from skills/<name>")
  .option("--provider <provider>", "deepseek, scripted, or openai", "deepseek")
  .option("--approval <mode>", "auto, interactive, or allow", "auto")
  .action(async (task: string, options: { skill?: string; provider: "scripted" | "deepseek" | "openai"; approval: "auto" | "interactive" | "allow" }) => {
    const runtime = await createRuntime({
      provider: options.provider,
      approval: options.approval
    });
    const skill = options.skill ? await runtime.skillLoader.load(options.skill) : undefined;
    const answer = await runtime.agent.run(task, { skill });
    console.log(answer);
  });

program
  .command("chat")
  .option("--skill <name>", "Skill name from skills/<name>")
  .option("--provider <provider>", "deepseek, scripted, or openai", "deepseek")
  .option("--approval <mode>", "auto, interactive, or allow", "auto")
  .action(async (options: { skill?: string; provider: "scripted" | "deepseek" | "openai"; approval: "auto" | "interactive" | "allow" }) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const runtime = await createRuntime({
      provider: options.provider,
      approval: options.approval,
      rl
    });
    const skill = options.skill ? await runtime.skillLoader.load(options.skill) : undefined;

    console.log("Agent chat started. Type exit to quit.");
    while (true) {
      const input = await rl.question("> ");
      if (input.trim().toLowerCase() === "exit") break;
      const answer = await runtime.agent.run(input, { skill });
      console.log(answer);
    }
    rl.close();
  });

program.command("tools:list").action(async () => {
  const runtime = await createRuntime({ provider: "scripted" });
  for (const tool of runtime.tools.list()) {
    console.log(`${tool.name} [${tool.risk}] - ${tool.description}`);
  }
});

program.command("skills:list").action(async () => {
  const runtime = await createRuntime({ provider: "scripted" });
  for (const skill of await runtime.skillLoader.list()) {
    console.log(skill);
  }
});

program
  .command("memory:add")
  .argument("<content>")
  .option("--type <type>", "user_preference, fact, or task_summary", "fact")
  .action(async (content: string, options: { type: "user_preference" | "fact" | "task_summary" }) => {
    const runtime = await createRuntime({ provider: "scripted" });
    const item = await runtime.memory.add({ type: options.type, content });
    console.log(item);
  });

program.command("memory:list").option("--limit <n>", "Number of memories", "10").action(async (options: { limit: string }) => {
  const runtime = await createRuntime({ provider: "scripted" });
  const items = await runtime.memory.listRecent(Number(options.limit));
  for (const item of items) {
    console.log(`${item.createdAt} [${item.type}] ${item.content}`);
  }
});

program.command("traces:list").action(async () => {
  const runtime = await createRuntime({ provider: "scripted" });
  const files = await runtime.trace.listFiles();
  for (const file of files) console.log(file);
});

program.command("traces:show").argument("<file>").action(async (file: string) => {
  const runtime = await createRuntime({ provider: "scripted" });
  console.log(await runtime.trace.read(file));
});

await program.parseAsync();
