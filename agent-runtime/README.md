# Agent Runtime

这是一个基于教程内容实现的完整 TypeScript + Node.js Agent Runtime 项目。

它包含：

- ModelProvider：`deepseek` 真实模型、`scripted` 模拟模型和 `openai` 兼容备用
- Agent Loop：多轮 tool calling 执行循环
- ToolRegistry：工具注册、schema 暴露、执行
- MCP Adapter：把 MCP 风格工具适配成 Runtime Tool
- SkillLoader：从 `skills/<name>/SKILL.md` 加载能力包
- MemoryStore：JSON 文件长期记忆
- ApprovalPolicy：高风险工具审批
- TraceLogger：JSONL 执行轨迹
- CLI：`run`、`chat`、`tools:list`、`skills:list`、`memory:*`、`traces:*`
- Tests：核心模块测试

## 安装

```bash
cd agent-runtime
npm install
```

## 使用 DeepSeek 运行

复制环境变量：

```bash
cp .env.example .env
```

填写 `DEEPSEEK_API_KEY`，然后运行：

```bash
npm run dev -- run "现在几点？顺便算一下 128 * 37"
npm run dev -- run --skill researcher "解释 MCP 是什么"
```

默认配置：

```bash
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
AGENT_MODEL_PROVIDER=deepseek
```

## 不需要 API Key 的本地模拟运行

如果只是学习 runtime 流程，可以切到 `scripted`：

```bash
npm run dev -- run --provider scripted "现在几点？顺便算一下 128 * 37"
npm run dev -- run --provider scripted --skill researcher "解释 MCP 是什么"
npm run dev -- tools:list
npm run dev -- skills:list
npm run dev -- memory:add "用户喜欢中文回答"
npm run dev -- memory:list
npm run dev -- traces:list
```

## 使用 OpenAI 兼容备用 Provider

复制环境变量：

```bash
cp .env.example .env
```

填写 `OPENAI_API_KEY`，然后运行：

```bash
npm run dev -- run --provider openai "现在几点？顺便算一下 12 + 30"
```

也可以用参数：

```bash
npm run dev -- run --provider openai "现在几点？"
```

## Chat 模式

```bash
npm run dev -- chat
npm run dev -- chat --skill researcher
```

输入 `exit` 退出。

## 验证

```bash
npm run typecheck
npm test
npm run build
```

## 目录

```txt
src/
  cli.ts
  core/
  model/
  tools/
  mcp/
  skills/
  memory/
  approval/
skills/
  researcher/
  coder/
traces/
```
