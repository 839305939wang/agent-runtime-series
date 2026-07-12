# Agent Desk 桌面端技术方案

## 1. 文档目标

本文档定义 Agent Desk 桌面端的完整技术实现方案。

Agent Desk 是一个本地运行的 AI Agent 桌面应用，核心能力包括：

```txt
DeepSeek 模型推理
Agent Runtime 执行循环
Tool Calling
MCP 工具接入
Skill 能力包
Memory 长期记忆
Trace 执行轨迹
高风险工具审批
本地配置和数据管理
```

本文档面向：

```txt
前端工程师
Electron 工程师
Agent Runtime 工程师
MCP/Tool 开发者
后续维护者
```

---

## 2. 总体技术选型

### 2.1 推荐方案

MVP 阶段推荐使用：

```txt
Electron + React + TypeScript + Vite + Node.js Runtime
```

原因：

```txt
1. 现有 agent-runtime 已经是 TypeScript + Node.js
2. Electron Main Process 可以直接复用 Node 能力
3. MCP stdio server 集成更自然
4. 本地文件、子进程、配置、日志管理简单
5. 第一版开发速度最快
```

### 2.2 技术栈

| 层级 | 技术 |
|---|---|
| 桌面容器 | Electron |
| 前端 UI | React + TypeScript |
| 构建 | Vite |
| 样式 | Tailwind CSS 或 CSS Modules |
| 图标 | lucide-react |
| Runtime | 现有 `agent-runtime` |
| 模型 | DeepSeek OpenAI-compatible API |
| MCP | `@modelcontextprotocol/sdk` |
| 本地存储 | SQLite + JSONL |
| 配置 | JSON + Keychain |
| 测试 | Vitest + Playwright |
| 打包 | electron-builder |

### 2.3 后续可替代方案

| 方案 | 优点 | 代价 |
|---|---|---|
| Tauri | 包体小、安全边界强 | Node runtime/MCP 集成更复杂 |
| Web App + Local Daemon | 可浏览器访问 | 分发和权限复杂 |
| Native Swift/Kotlin | 原生体验最好 | 跨平台成本高 |

MVP 先用 Electron，后续如果产品稳定，再评估 Tauri。

---

## 3. 系统总体架构

### 3.1 架构图

```mermaid
flowchart LR
  subgraph Renderer["Renderer Process"]
    UI["React UI"]
    Store["UI State Store"]
    Views["Chat / Trace / Memory / Skills / MCP / Settings"]
  end

  subgraph Preload["Preload Bridge"]
    Bridge["window.agent API"]
  end

  subgraph Main["Electron Main Process"]
    IPC["IPC Handlers"]
    RunManager["Run Manager"]
    Approval["Approval Manager"]
    Config["Config Service"]
    Runtime["Agent Runtime"]
    EventBus["Event Bus"]
  end

  subgraph RuntimeLayer["Runtime Layer"]
    Model["DeepSeek Provider"]
    Tools["Tool Registry"]
    MCP["MCP Manager"]
    Skills["Skill Loader"]
    Memory["Memory Store"]
    Trace["Trace Logger"]
  end

  subgraph LocalData["Local Data"]
    SQLite["SQLite"]
    JSONL["Trace JSONL"]
    SkillFiles["Skill Files"]
    ConfigFiles["Config JSON"]
    Keychain["System Keychain"]
  end

  UI --> Bridge
  Bridge --> IPC
  IPC --> RunManager
  RunManager --> Runtime
  Runtime --> RuntimeLayer
  RuntimeLayer --> LocalData
  Runtime --> EventBus
  EventBus --> IPC
  IPC --> Bridge
  Bridge --> UI
```

### 3.2 进程职责

| 进程 | 职责 | 禁止事项 |
|---|---|---|
| Renderer | UI 渲染、用户交互、状态展示 | 不能直接访问 Node API |
| Preload | 暴露安全 IPC API | 不做业务逻辑 |
| Main | Runtime、文件、MCP、配置、审批 | 不直接渲染复杂 UI |
| Runtime | 模型推理、工具调用、Memory、Trace | 不依赖 Electron UI |

### 3.3 核心原则

```txt
Renderer 无 Node 权限
所有危险操作进入 Main Process
Runtime 和 UI 解耦
所有 Agent 行为可 Trace
所有高风险工具必须审批
模型 Provider 可替换
MCP Server 可启停
```

---

## 4. 项目目录结构

推荐 monorepo 结构：

```txt
agent-desktop/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json

  apps/
    desktop/
      electron/
        main.ts
        preload.ts
        ipc/
          agent-ipc.ts
          config-ipc.ts
          memory-ipc.ts
          mcp-ipc.ts
          skills-ipc.ts
          trace-ipc.ts
        services/
          run-manager.ts
          approval-manager.ts
          config-service.ts
          keychain-service.ts
          mcp-manager.ts
      src/
        App.tsx
        main.tsx
        routes.tsx
        pages/
          ChatPage.tsx
          TracePage.tsx
          MemoryPage.tsx
          SkillsPage.tsx
          ToolsPage.tsx
          McpPage.tsx
          SettingsPage.tsx
        components/
          AppShell.tsx
          Sidebar.tsx
          ToolTimeline.tsx
          ApprovalDialog.tsx
          MessageList.tsx
          RunStatusBadge.tsx
          CodeBlock.tsx
        state/
          agent-store.ts
          settings-store.ts
        styles/
          globals.css
      index.html
      vite.config.ts

  packages/
    runtime/
      src/
        core/
        model/
        tools/
        mcp/
        skills/
        memory/
        approval/
        trace/
    shared/
      src/
        ipc-types.ts
        agent-events.ts
        config-types.ts
        tool-types.ts

  resources/
    default-skills/
      researcher/
      coder/

  docs/
    product-plan.md
    technical-plan.md
```

如果第一版不想做 monorepo，可以先把 `packages/runtime` 直接引用现有 `/agent-runtime` 项目。

---

## 5. Runtime 集成方案

### 5.1 复用现有 agent-runtime

现有项目：

```txt
/Users/mac/Documents/阿根廷/agent-runtime
```

已经包含：

```txt
AgentRuntime
DeepSeekModelProvider
ToolRegistry
Mock MCP Adapter
SkillLoader
JsonMemoryStore
TraceLogger
ApprovalPolicy
CLI
Tests
```

桌面端不应该重写 Runtime，而应该把它作为库使用。

### 5.2 Runtime 封装

Main Process 中新增 `DesktopRuntimeService`：

```ts
export class DesktopRuntimeService {
  private runtime: AgentRuntime;

  constructor(private deps: {
    configService: ConfigService;
    mcpManager: McpManager;
    approvalManager: ApprovalManager;
    eventBus: AgentEventBus;
  }) {}

  async runTask(input: RunTaskInput): Promise<{ runId: string }> {
    // 1. 读取配置
    // 2. 创建 ModelProvider
    // 3. 加载 Skill
    // 4. 注册本地 tools 和 MCP tools
    // 5. 创建 AgentRuntime
    // 6. 启动任务并向 UI 发送事件
  }
}
```

### 5.3 Runtime 事件化

现有 Runtime 偏 CLI 执行，需要增强成事件流：

```ts
export type AgentEvent =
  | { type: "run_start"; runId: string; input: string; skill?: string }
  | { type: "model_start"; runId: string }
  | { type: "model_end"; runId: string; responseId: string }
  | { type: "tool_call"; runId: string; callId: string; name: string; args: unknown; risk: ToolRisk }
  | { type: "approval_required"; runId: string; callId: string; name: string; args: unknown }
  | { type: "tool_result"; runId: string; callId: string; result: unknown; durationMs: number }
  | { type: "final"; runId: string; output: string }
  | { type: "error"; runId: string; message: string; code?: string };
```

Runtime 每一步都 emit event：

```txt
run_start
model_start
model_end
tool_call
approval_required
tool_result
final
```

UI 根据事件实时更新 Chat 和右侧 Tool Timeline。

---

## 6. DeepSeek 模型接入

### 6.1 默认模型 Provider

桌面端默认使用 DeepSeek：

```txt
Provider: DeepSeek
Base URL: https://api.deepseek.com
Default model: deepseek-chat
```

配置项：

```ts
export type ModelConfig = {
  provider: "deepseek" | "openai" | "local" | "custom";
  apiKeyRef: string;
  baseURL: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
};
```

### 6.2 DeepSeek Provider

DeepSeek 兼容 OpenAI Chat Completions 格式，因此可以使用 OpenAI SDK：

```ts
const client = new OpenAI({
  apiKey: deepseekApiKey,
  baseURL: "https://api.deepseek.com"
});
```

Provider 负责：

```txt
Runtime tools -> OpenAI-compatible tools
Runtime tool outputs -> role: "tool"
DeepSeek tool_calls -> Runtime FunctionCall
DeepSeek message.content -> outputText
```

### 6.3 多轮工具调用上下文

DeepSeek Chat Completions 不使用 `previous_response_id`，因此 Provider 需要维护 message history：

```ts
private histories = new Map<string, ChatMessage[]>();
```

流程：

```txt
第一轮：
system + user + tools -> assistant tool_calls

第二轮：
system + user + assistant tool_calls + tool outputs -> assistant final
```

### 6.4 模型配置安全

API Key 不应写入：

```txt
Trace
日志
错误弹窗
导出文件
普通 config.json 明文
```

推荐存储：

```txt
macOS: Keychain
Windows: Credential Manager
Linux: Secret Service
```

MVP 可以先使用本地加密文件，但 UI 需要提示风险。

---

## 7. Tool 系统

### 7.1 Tool 定义

```ts
export type ToolRisk = "low" | "medium" | "high";

export type Tool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  risk: ToolRisk;
  execute: (args: unknown, context: ToolContext) => Promise<unknown>;
};
```

### 7.2 内置工具

MVP 内置：

| Tool | 风险 | 说明 |
|---|---|---|
| `get_current_time` | low | 获取当前时间 |
| `add_numbers` | low | 数字相加 |
| `multiply_numbers` | low | 数字相乘 |
| `read_file` | medium | 读取 workspace 内文件 |
| `list_directory` | medium | 列目录 |
| `search_files` | medium | 搜索文件 |
| `write_file` | high | 写文件 |
| `delete_file` | high | 删除文件 |
| `run_shell` | high | 执行命令 |

### 7.3 文件工具沙箱

所有文件路径必须限制在 workspace 内：

```ts
function resolveInsideWorkspace(workspace: string, requestedPath: string) {
  const resolved = path.resolve(workspace, requestedPath);
  const root = path.resolve(workspace);

  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Path escapes workspace.");
  }

  return resolved;
}
```

### 7.4 Tool UI 展示

每个工具在 UI 显示：

```txt
名称
描述
风险等级
参数 Schema
来源：builtin / mcp / plugin
启用状态
最近调用次数
最近错误
```

---

## 8. MCP 管理方案

### 8.1 MCP Server 配置

```ts
export type McpServerConfig = {
  id: string;
  name: string;
  enabled: boolean;
  transport: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
  workingDirectory?: string;
};
```

### 8.2 MCP Manager 职责

```txt
读取 MCP server 配置
启动 stdio MCP client
测试连接
listTools
把 MCP tools 适配成 Runtime tools
维护连接状态
记录错误日志
停止 server
```

### 8.3 MCP Tool 命名

所有 MCP tool 加命名空间：

```txt
mcp__filesystem__read_file
mcp__github__create_issue
mcp__browser__open_page
```

避免和内置工具冲突。

### 8.4 MCP 状态

```ts
export type McpServerStatus =
  | "stopped"
  | "starting"
  | "connected"
  | "error";
```

UI 需要展示：

```txt
连接状态
启动时间
发现的工具数量
最近错误
server command
```

---

## 9. Skill 系统

### 9.1 Skill 文件结构

```txt
skills/
  researcher/
    SKILL.md
    config.json
  coder/
    SKILL.md
    config.json
```

### 9.2 Skill Config

```ts
export type SkillConfig = {
  name: string;
  description?: string;
  allowedTools?: string[];
  enabled?: boolean;
  icon?: string;
};
```

### 9.3 Skill 在 Runtime 中的作用

Skill 会影响：

```txt
instructions
allowed tools
回答风格
任务流程
安全约束
```

### 9.4 Skill 编辑器

UI 提供：

```txt
Skill 列表
SKILL.md Markdown 编辑
config.json 可视化表单
Allowed Tools 勾选
保存
恢复默认
```

保存后 Main Process 写入本地文件。

---

## 10. Memory 设计

### 10.1 Memory 类型

```ts
export type MemoryType =
  | "user_preference"
  | "fact"
  | "task_summary";
```

### 10.2 SQLite Schema

```sql
CREATE TABLE memories (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  source_run_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_memories_type ON memories(type);
CREATE INDEX idx_memories_created_at ON memories(created_at);
```

MVP 可以先复用 JSON 文件，桌面端稳定后迁移 SQLite。

### 10.3 Memory 注入策略

运行前：

```txt
1. 读取最近 N 条用户偏好
2. 根据输入关键词搜索相关 memory
3. 注入 instructions
```

注入格式：

```txt
Relevant memory:
- [user_preference] 用户喜欢中文回答
- [fact] 当前项目使用 Electron + Agent Runtime
```

### 10.4 Memory UI

功能：

```txt
列表
搜索
新增
编辑
删除
按类型过滤
按来源 run 查看
```

---

## 11. Trace 设计

### 11.1 Trace 事件

```ts
export type TraceEvent =
  | { type: "run_start"; runId: string; input: string; at: string }
  | { type: "model_start"; runId: string; at: string }
  | { type: "model_end"; runId: string; responseId: string; at: string }
  | { type: "tool_call"; runId: string; name: string; args: unknown; at: string }
  | { type: "tool_result"; runId: string; name: string; result: unknown; at: string }
  | { type: "approval_required"; runId: string; name: string; args: unknown; at: string }
  | { type: "final"; runId: string; output: string; at: string }
  | { type: "error"; runId: string; message: string; at: string };
```

### 11.2 存储格式

MVP 使用 JSONL：

```txt
traces/
  2026-07-12.jsonl
```

每行一个事件：

```json
{"type":"tool_call","runId":"abc","name":"read_file","args":{"path":"README.md"},"at":"2026-07-12T10:00:00.000Z"}
```

### 11.3 Trace UI

Trace 页面分两列：

```txt
左侧：Run 列表
右侧：Run 时间线详情
```

支持：

```txt
按日期过滤
按状态过滤
按工具过滤
查看原始 JSON
复制错误
重新运行任务
导出 Trace
```

---

## 12. 审批系统

### 12.1 审批触发

满足以下条件时触发审批：

```txt
Tool risk = high
MCP tool 被标记为 high
用户配置要求 medium 也审批
工具目标路径敏感
命令包含危险关键字
```

### 12.2 审批流程

```mermaid
sequenceDiagram
  participant R as Runtime
  participant A as ApprovalManager
  participant UI as Renderer
  participant U as User

  R->>A: requestApproval(toolCall)
  A->>UI: approval_required event
  UI->>U: show modal
  U->>UI: approve / reject
  UI->>A: approval result
  A-->>R: boolean
  R->>R: execute or return TOOL_REJECTED
```

### 12.3 Approval Manager

```ts
export class ApprovalManager {
  private pending = new Map<string, PendingApproval>();

  request(input: ApprovalRequest): Promise<ApprovalResult> {
    // 1. 保存 pending approval
    // 2. 向 UI 发事件
    // 3. 等待用户 approve/reject
    // 4. 超时则 reject
  }

  resolve(input: {
    approvalId: string;
    approved: boolean;
  }) {
    // resolve pending promise
  }
}
```

### 12.4 审批安全规则

```txt
高风险操作默认拒绝超时
Approve 不允许作为默认焦点
危险参数必须展示完整
Reject 后不执行工具
审批结果写入 Trace
```

---

## 13. IPC 设计

### 13.1 IPC 命名规范

```txt
agent:run-task
agent:stop-run
agent:approve-tool-call
agent:on-event

config:get
config:update

memory:list
memory:add
memory:update
memory:delete

skills:list
skills:get
skills:update

mcp:list
mcp:add
mcp:update
mcp:test
mcp:start
mcp:stop

trace:list-runs
trace:get-run
```

### 13.2 Preload API

```ts
export type AgentApi = {
  runTask(input: RunTaskInput): Promise<{ runId: string }>;
  stopRun(runId: string): Promise<void>;
  approveToolCall(input: ApproveToolCallInput): Promise<void>;
  onEvent(handler: (event: AgentEvent) => void): () => void;

  config: {
    get(): Promise<AppConfig>;
    update(input: Partial<AppConfig>): Promise<AppConfig>;
  };

  memory: {
    list(): Promise<MemoryItem[]>;
    add(input: AddMemoryInput): Promise<MemoryItem>;
    delete(id: string): Promise<void>;
  };
};
```

### 13.3 类型共享

IPC 类型放到：

```txt
packages/shared/src/
  ipc-types.ts
  agent-events.ts
  config-types.ts
```

Renderer 和 Main 共同依赖，避免字符串漂移。

---

## 14. 前端状态管理

### 14.1 推荐 Zustand

MVP 可以使用 Zustand：

```txt
轻量
类型友好
适合事件流
不需要复杂样板代码
```

### 14.2 Store 划分

```txt
agentRunStore
  currentRun
  messages
  events
  toolCalls
  approvalQueue

settingsStore
  modelConfig
  runtimeConfig
  securityConfig

memoryStore
  memories
  filters

skillsStore
  skills
  selectedSkill

mcpStore
  servers
  statuses
```

### 14.3 Event Reducer

UI 根据 AgentEvent 更新状态：

```ts
function applyAgentEvent(state: AgentRunState, event: AgentEvent) {
  switch (event.type) {
    case "run_start":
      return startRun(state, event);
    case "tool_call":
      return addToolCall(state, event);
    case "tool_result":
      return completeToolCall(state, event);
    case "approval_required":
      return addApproval(state, event);
    case "final":
      return finishRun(state, event);
  }
}
```

---

## 15. UI 实现方案

### 15.1 设计风格

采用 macOS 磨砂半透明桌面应用风格：

```txt
浅色主界面
半透明侧栏
玻璃质感面板
紧凑信息密度
清晰状态色
工具型布局
```

### 15.2 组件结构

```txt
AppShell
  Sidebar
  TopBar
  PageContent
  InspectorPanel

ChatPage
  MessageList
  ToolTimeline
  Composer
  ApprovalDialog

TracePage
  RunList
  RunTimeline
  EventDetailDrawer

SkillsPage
  SkillList
  SkillEditor
  AllowedToolsPanel

McpPage
  McpServerList
  McpServerForm
  DiscoveredToolsPanel

SettingsPage
  ModelSettings
  RuntimeSettings
  SecuritySettings
```

### 15.3 CSS 材质

```css
.glass-panel {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(24px) saturate(1.4);
  border: 1px solid rgba(255, 255, 255, 0.68);
  box-shadow:
    0 20px 60px rgba(15, 23, 42, 0.10),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.sidebar-vibrancy {
  background: rgba(247, 250, 252, 0.58);
  backdrop-filter: blur(32px) saturate(1.5);
}
```

### 15.4 可访问性

```txt
按钮有 aria-label
状态不只依赖颜色
键盘可操作审批弹窗
危险按钮需明确文本
代码块可复制
输入区支持快捷键
```

---

## 16. 配置管理

### 16.1 AppConfig

```ts
export type AppConfig = {
  model: {
    provider: "deepseek" | "openai" | "local" | "custom";
    baseURL: string;
    model: string;
    temperature: number;
    maxTokens?: number;
  };
  runtime: {
    workspace: string;
    maxSteps: number;
    toolTimeoutMs: number;
  };
  security: {
    requireApprovalForHighRisk: boolean;
    allowShell: boolean;
    allowFileWrite: boolean;
  };
  storage: {
    dataDir: string;
  };
};
```

### 16.2 配置文件路径

```txt
macOS:
~/Library/Application Support/Agent Desk/config.json

Windows:
%APPDATA%/Agent Desk/config.json

Linux:
~/.config/agent-desk/config.json
```

### 16.3 机密信息

```txt
DeepSeek API Key
MCP env token
GitHub token
```

存入 Keychain，只在配置中保存引用：

```json
{
  "model": {
    "provider": "deepseek",
    "apiKeyRef": "agent-desk/deepseek/default"
  }
}
```

---

## 17. 错误处理

### 17.1 错误分类

```ts
export type AppErrorCode =
  | "MODEL_AUTH_FAILED"
  | "MODEL_RATE_LIMITED"
  | "MODEL_TIMEOUT"
  | "TOOL_FAILED"
  | "TOOL_REJECTED"
  | "TOOL_TIMEOUT"
  | "MCP_CONNECTION_FAILED"
  | "MCP_TOOL_FAILED"
  | "CONFIG_INVALID"
  | "WORKSPACE_FORBIDDEN";
```

### 17.2 UI 展示策略

| 错误 | 展示 |
|---|---|
| 模型鉴权失败 | Settings 引导用户检查 API Key |
| 工具失败 | Tool Timeline 展示错误详情 |
| 高风险拒绝 | Chat 中显示“操作已拒绝” |
| MCP 连接失败 | MCP 页面显示连接日志 |
| 文件越界 | 明确提示路径不在 workspace 内 |

### 17.3 失败恢复

```txt
工具失败 -> 返回错误给模型，让模型解释或换方案
模型失败 -> 展示错误，允许重试
MCP 失败 -> 禁用该 server，保留其他工具
审批超时 -> 默认 reject
```

---

## 18. 测试方案

### 18.1 单元测试

覆盖：

```txt
ToolRegistry
SkillLoader
MemoryStore
TraceLogger
DeepSeekProvider response adapter
MCP tool adapter
ApprovalManager
Path sandbox
```

### 18.2 集成测试

覆盖：

```txt
runTask -> model tool call -> tool execute -> final
approval_required -> reject -> final
MCP server listTools -> register tools
Skill allowedTools 限制生效
Memory 注入 instructions
```

### 18.3 E2E 测试

使用 Playwright Electron：

```txt
启动应用
填写设置
发送任务
看到 tool timeline
触发审批
点击 reject
查看 Trace
新增 Memory
编辑 Skill
```

### 18.4 Mock 策略

测试环境默认使用：

```txt
ScriptedModelProvider
MockMcpClient
Temp data dir
InMemoryApproval
```

避免测试依赖真实 DeepSeek API。

---

## 19. 打包与发布

### 19.1 打包工具

推荐：

```txt
electron-builder
```

目标：

```txt
macOS: dmg + zip
Windows: nsis
Linux: AppImage
```

### 19.2 macOS 权限

可能涉及：

```txt
文件访问
网络访问
Keychain
子进程启动 MCP server
```

需要注意：

```txt
签名
Notarization
沙箱策略
自动更新
```

### 19.3 自动更新

MVP 可暂不做，后续使用：

```txt
electron-updater
GitHub Releases
私有更新源
```

---

## 20. 性能方案

### 20.1 Renderer 性能

```txt
消息列表虚拟滚动
Trace 大文件分页
Tool result 大 JSON 折叠
代码块懒渲染
```

### 20.2 Main Process 性能

```txt
长任务异步执行
MCP server 单独进程
大文件读取限制大小
Trace 写入追加 JSONL
避免阻塞 IPC
```

### 20.3 限制策略

```txt
单次 tool output 最大大小
单次 run 最大 steps
单工具最大执行时间
单 trace 文件按日期滚动
```

---

## 21. 安全方案

### 21.1 Electron 安全配置

```ts
new BrowserWindow({
  webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
    sandbox: true,
    preload: preloadPath
  }
});
```

### 21.2 禁止 Renderer 直接能力

Renderer 不允许：

```txt
读写文件
执行 shell
访问 env
启动 MCP server
直接调用模型 API
读取 API Key
```

### 21.3 敏感信息脱敏

Trace 和日志中脱敏：

```txt
API Key
Authorization header
MCP env token
用户显式标记的 secret
```

### 21.4 高风险命令检测

`run_shell` 这类工具需要额外检测：

```txt
rm -rf
sudo
chmod
curl | sh
写入系统目录
访问 ~/.ssh
```

MVP 可以默认禁用 shell 工具。

---

## 22. 开发里程碑

### Milestone 1：桌面壳和基础 Chat

周期：3-5 天

```txt
Electron + React + Vite
AppShell
Chat 页面
runTask IPC
ScriptedModelProvider 跑通
```

验收：

```txt
桌面窗口可启动
输入任务后有回复
UI 能显示 run_start/final
```

### Milestone 2：接入 DeepSeek 和 Tool Timeline

周期：3-5 天

```txt
DeepSeek 设置页
DeepSeek Provider 接入
ToolRegistry 接入
Tool Timeline UI
Trace JSONL
```

验收：

```txt
DeepSeek 能正常回答
模型能调用 add_numbers/read_file
UI 显示 tool_call/tool_result
```

### Milestone 3：审批系统

周期：2-4 天

```txt
ApprovalManager
ApprovalDialog
高风险工具暂停
Approve/Reject
Trace 审批记录
```

验收：

```txt
delete_file 会弹窗
Reject 后不执行
Approve 后执行
```

### Milestone 4：Memory / Skill / Trace 页面

周期：4-7 天

```txt
Memory CRUD
Skill 编辑
Trace 查看器
Run 详情
```

验收：

```txt
用户可新增 Memory
Skill 可影响工具白名单
Trace 可复盘完整 run
```

### Milestone 5：MCP 管理

周期：5-8 天

```txt
MCP 配置页面
stdio MCP client
listTools
工具注册
连接日志
```

验收：

```txt
可新增 MCP server
可发现 tools
Chat 中可调用 MCP tool
```

---

## 23. 首版验收清单

### 功能

```txt
[ ] 可配置 DeepSeek API Key
[ ] 可发送任务并收到回复
[ ] 可显示工具调用时间线
[ ] 可调用本地 read_file / get_current_time / math tools
[ ] 高风险工具触发审批
[ ] Memory 可新增和展示
[ ] Skill 可选择和编辑
[ ] Trace 可查看完整 run
[ ] MCP server 可配置和发现工具
```

### 安全

```txt
[ ] Renderer 无 Node 权限
[ ] API Key 不进入 Trace
[ ] 文件工具限制 workspace
[ ] 高风险工具默认审批
[ ] 审批超时默认拒绝
```

### 工程

```txt
[ ] typecheck 通过
[ ] unit tests 通过
[ ] Electron app 可启动
[ ] macOS build 可生成
[ ] README 包含开发和打包说明
```

---

## 24. 关键风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| DeepSeek tool calling 表现不稳定 | Agent 调工具失败 | 保留 JSON action 降级和 scripted 测试 |
| MCP server 权限过大 | 安全风险 | 工具风险分级、逐工具启停、审批 |
| Trace 数据过大 | UI 卡顿 | JSONL 分页、虚拟列表、结果折叠 |
| Electron 安全配置不当 | 本地风险 | 关闭 nodeIntegration、使用 preload 白名单 |
| Skill 编辑误配置 | Agent 行为异常 | 保存前校验 config，提供恢复默认 |
| API Key 泄露 | 严重风险 | Keychain 存储、日志脱敏 |

---

## 25. 总结

Agent Desk 的技术核心不是“做一个聊天窗口”，而是把 Agent Runtime 产品化：

```txt
模型推理可切换
工具调用可观察
危险操作可审批
执行过程可复盘
能力包可编辑
MCP 工具可管理
本地数据可控
```

MVP 的最小闭环是：

```txt
Electron Shell
  + DeepSeek Provider
  + Agent Runtime
  + Tool Timeline
  + Approval Dialog
  + Trace Logger
```

先把这个闭环做扎实，再逐步扩展 Memory、Skill、MCP 和多模型路由。

