# Agent Desk Desktop

Agent Desk 是基于产品方案和技术方案实现的 Electron 桌面端 MVP。

## 功能

- macOS 磨砂半透明风格 UI
- Chat 工作台
- Live Run 工具调用时间线
- 高风险工具审批弹窗
- Trace 查看器
- Memory 管理
- Skill 管理
- Tools 列表
- MCP Server 管理
- DeepSeek / scripted provider 配置

## 安装

```bash
cd agent-runtime
npm install
npm run build

cd ../agent-desktop
npm install
```

## 开发运行

```bash
npm run dev
```

默认 provider 是 `scripted`，不需要 API key。要使用 DeepSeek，在 Settings 页面填写 API key，或复制 `.env.example` 后配置环境变量。

## 测试

```bash
npm run typecheck
npm test
npm run build
```
