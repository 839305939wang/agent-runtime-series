## 第 7 章：实现 Skill 系统

### 7.1 Skill 的设计目标

Skill 是为了让 Agent 在不同任务场景下拥有不同策略。

例如：

```txt
researcher：事实核查、总结、引用来源
coder：读代码、改代码、运行测试
operator：调用系统工具、执行流程
writer：写作、润色、风格控制
```

### 7.2 Skill 文件结构

创建：

```txt
skills/researcher/SKILL.md
skills/researcher/config.json
```

`SKILL.md`：

```md
# Researcher Skill

You are a careful research agent.

Rules:
- Prefer using tools when facts need verification.
- Separate facts from assumptions.
- Mention uncertainty clearly.
- Keep the final answer concise and structured.
```

`config.json`：

```json
{
  "name": "researcher",
  "description": "Research and fact-checking skill",
  "allowedTools": [
    "get_current_time",
    "add_numbers",
    "multiply_numbers"
  ]
}
```

### 7.3 定义 Skill 类型

创建：

```txt
src/skills/skill.ts
```

```ts
export type Skill = {
  name: string;
  description?: string;
  instructions: string;
  allowedTools?: string[];
};
```

### 7.4 实现 SkillLoader

创建：

```txt
src/skills/skill-loader.ts
```

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { Skill } from "./skill.js";

export class SkillLoader {
  constructor(private rootDir = "skills") {}

  async load(name: string): Promise<Skill> {
    const dir = path.resolve(this.rootDir, name);

    const instructions = await fs.readFile(
      path.join(dir, "SKILL.md"),
      "utf8"
    );

    const configRaw = await fs.readFile(
      path.join(dir, "config.json"),
      "utf8"
    );

    const config = JSON.parse(configRaw);

    return {
      ...config,
      instructions
    };
  }

  async list() {
    const root = path.resolve(this.rootDir);
    const entries = await fs.readdir(root, { withFileTypes: true });

    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  }
}
```

### 7.5 让 AgentRuntime 支持 Skill

修改 `AgentRuntime.run`：

```ts
import { Skill } from "../skills/skill.js";

async run(input: string, options?: { skill?: Skill }) {
  const instructions = [
    "You are a helpful agent.",
    "Use tools when they are useful.",
    "Do not invent tool results.",
    options?.skill?.instructions
  ]
    .filter(Boolean)
    .join("\n\n");

  const toolRegistry = options?.skill?.allowedTools
    ? this.options.tools.filterByNames(options.skill.allowedTools)
    : this.options.tools;

  // 后续使用 toolRegistry.toOpenAITools()
}
```

本章验收：

```txt
你可以通过 --skill researcher 改变 agent 的行为。
Skill 可以限制可用工具范围。
```
