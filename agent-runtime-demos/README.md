# Agent Runtime Demos

这个目录为教程的每一个章节提供一个对应 demo。所有 demo 都使用 TypeScript + Node.js；共享 runtime 已支持 DeepSeek provider，章节 demo 默认仍可用 `ScriptedModelProvider` 离线演示，避免批量运行章节时产生大量 API 调用。

## 安装

```bash
cd agent-runtime-demos
npm install
```

## 配置 DeepSeek

```bash
cp .env.example .env
```

填写：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek API Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

## 运行单个章节

```bash
npm run demo -- 05
npm run demo -- 08
npm run demo -- 16
```

## 运行全部 demo

```bash
npm run demo:all
```

## Demo 索引

- `guide`：导读 demo，展示整体目录和运行方式。
- `00`：最终目标结构。
- `01`：Agent Runtime 核心概念。
- `02`：项目初始化结构。
- `03`：模型调用层。
- `04`：Tool 系统。
- `05`：Agent Loop。
- `06`：Tool 执行安全性。
- `07`：Skill 系统。
- `08`：MCP 工具适配。
- `09`：Memory。
- `10`：审批系统。
- `11`：Trace 日志。
- `12`：CLI 命令结构。
- `13`：Chat 模式。
- `14`：错误恢复。
- `15`：测试思路。
- `16`：最终验收任务。
- `17`：进一步升级方向。
- `99`：最后总结。

## 文件结构

```txt
agent-runtime-demos/
  src/
    run.ts
    shared/runtime.ts
    chapters/*.ts
```

这些 demo 的重点是学习 runtime 构造，不追求生产级完整实现。你可以把 `src/shared/runtime.ts` 当作一个最小可改造骨架，逐章把功能补强。

## DeepSeek Provider

DeepSeek provider 位于 `src/shared/runtime.ts` 的 `DeepSeekModelProvider`。第 3、5、16 章已经支持通过环境变量自动切换到 DeepSeek：

```bash
DEMO_MODEL_PROVIDER=deepseek npm run demo -- 05
```

如果你希望其他章节也改成真实模型，只需要把该章节里的：

```ts
new ScriptedModelProvider(...)
```

替换成：

```ts
new DeepSeekModelProvider()
```

DeepSeek 官方 API 使用 OpenAI-compatible 格式，base URL 为 `https://api.deepseek.com`。
