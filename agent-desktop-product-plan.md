# Agent 桌面端产品方案

## 1. 产品概述

### 1.1 产品名称

暂定名：**Agent Desk**

Agent Desk 是一个面向开发者、研究者和高频知识工作者的本地 Agent 桌面端。它把模型推理、工具调用、MCP、Skill、Memory、Trace 和人工审批整合到一个可视化工作台里，让用户能清楚地看到 Agent 正在做什么、为什么这么做，以及哪些操作需要授权。

### 1.2 产品定位

```txt
一个可观察、可控制、可扩展的本地 Agent 控制台。
```

它不是单纯聊天软件，也不是只有命令行的 agent runtime，而是一个桌面端运行环境：

```txt
ChatGPT-like UI
  + 本地工具执行
  + MCP 工具管理
  + Skill 能力包
  + Memory 长期记忆
  + Trace 执行轨迹
  + 高风险操作审批
```

### 1.3 目标用户

| 用户类型 | 核心需求 |
|---|---|
| 开发者 | 让 Agent 读代码、跑命令、调用工具、生成修改建议 |
| AI 应用开发者 | 调试 Agent Runtime、Tool Calling、MCP、Trace |
| 研究者 | 管理资料、总结文档、调用检索工具 |
| 自动化用户 | 通过本地工具和 MCP 串联工作流 |
| 团队技术负责人 | 希望 Agent 的行为可审计、可审批、可复盘 |

### 1.4 核心价值

```txt
可观察：每一步工具调用和模型响应都可见
可控制：危险操作必须审批
可扩展：支持本地 tools、MCP、skills、自定义模型
可本地化：Memory、Trace、Skill、配置都存本地
可切换：支持 DeepSeek、OpenAI-compatible、本地模型
```

---

## 2. 产品目标

### 2.1 MVP 目标

第一版目标是做出一个真正可用的本地 Agent 工作台：

```txt
1. 用户可以在桌面端输入任务
2. Agent 可以调用模型推理
3. Agent 可以执行本地 tools
4. UI 可以实时显示 tool call / tool result
5. 高风险工具调用前弹窗审批
6. 用户可以查看 Memory、Skill、Trace
7. 用户可以配置 DeepSeek API Key 和模型
8. 用户可以管理 MCP server 配置
```

### 2.2 非目标

MVP 阶段暂不做：

```txt
多用户协作
云同步
插件市场
复杂权限角色系统
移动端
完整 IDE 替代
完整浏览器自动化
```

---

## 3. 功能范围

### 3.1 一级模块

```mermaid
mindmap
  root((Agent Desk))
    Chat 工作台
      多轮对话
      任务执行
      工具调用流
      审批弹窗
    Trace 轨迹
      运行记录
      模型请求
      工具调用
      错误复盘
    Memory 记忆
      用户偏好
      项目事实
      任务摘要
      搜索与编辑
    Skill 能力包
      Skill 列表
      SKILL.md 编辑
      工具白名单
      启用状态
    Tools 工具
      本地工具
      风险等级
      参数 Schema
      测试调用
    MCP 管理
      Server 配置
      启停状态
      工具发现
      连接日志
    Settings 设置
      DeepSeek Key
      模型选择
      工作目录
      数据路径
```

### 3.2 MVP 功能清单

| 模块 | 功能 | 优先级 |
|---|---|---|
| Chat | 输入任务、显示回复 | P0 |
| Chat | 实时显示工具调用 | P0 |
| Chat | 选择 Skill | P0 |
| Approval | 高风险工具确认 | P0 |
| Settings | DeepSeek API Key 配置 | P0 |
| Tools | 本地工具列表 | P0 |
| Trace | 查看运行轨迹 | P0 |
| Memory | 查看/新增/删除记忆 | P1 |
| Skills | 查看/编辑 Skill | P1 |
| MCP | 配置 MCP server | P1 |
| MCP | 工具发现和启停 | P1 |
| Debug | 错误详情面板 | P1 |
| Export | 导出 Trace | P2 |
| Model | 多模型配置 | P2 |

---

## 4. 信息架构

### 4.1 页面结构

```mermaid
flowchart TD
  A["Agent Desk"] --> B["Chat 工作台"]
  A --> C["Trace 轨迹"]
  A --> D["Memory 记忆"]
  A --> E["Skills 能力包"]
  A --> F["Tools 工具"]
  A --> G["MCP 管理"]
  A --> H["Settings 设置"]

  B --> B1["任务输入区"]
  B --> B2["对话消息区"]
  B --> B3["执行步骤流"]
  B --> B4["审批弹窗"]

  C --> C1["Run 列表"]
  C --> C2["Run 详情"]
  C --> C3["Tool Call 时间线"]

  D --> D1["Memory 列表"]
  D --> D2["新增 Memory"]
  D --> D3["搜索 Memory"]

  E --> E1["Skill 列表"]
  E --> E2["Skill 编辑器"]
  E --> E3["Allowed Tools"]

  G --> G1["Server 列表"]
  G --> G2["Server 表单"]
  G --> G3["Discovered Tools"]
```

### 4.2 全局布局

桌面端采用三栏布局：

```txt
左侧：主导航
中间：当前页面主内容
右侧：上下文侧栏，如执行步骤、详情、配置摘要
```

原因：

```txt
Agent 产品的核心不是单个回答，而是执行过程。
三栏布局能同时展示对话、工具调用和上下文信息。
```

---

## 5. 视觉设计方向

### 5.1 设计原则

```txt
安静、专业、可扫描
信息密度高但不拥挤
重要状态清晰
危险操作醒目
不要做营销式大 Hero
不要过度装饰
```

### 5.2 视觉风格

| 项目 | 建议 |
|---|---|
| 整体风格 | 工具型桌面应用，类似 IDE + Agent 控制台 |
| 主色 | 中性灰 + 蓝绿色状态色 |
| 强调色 | 蓝色用于当前任务，绿色用于成功，红色用于危险 |
| 字体 | 系统字体，代码区使用等宽字体 |
| 圆角 | 6px - 8px |
| 间距 | 8px 网格 |
| 图标 | 使用 lucide-react |
| 动效 | 轻量，主要用于 streaming、tool running、审批状态 |

### 5.3 状态色

```txt
Running：蓝色
Success：绿色
Warning：黄色
Danger：红色
Muted：灰色
```

---

## 6. 核心页面视觉设计图

### 6.0 高保真设计稿总览

下图是 Agent Desk 桌面端 MVP 的高保真设计稿总览，覆盖 Chat 工作台、审批弹窗、Trace 查看器、Skill 管理、MCP 管理和 Settings 设置页。

![Agent Desk 磨砂半透明设计稿总览](/Users/mac/Documents/阿根廷/agent-desktop-design-assets/agent-desk-design-board-frosted.png)

### 6.1 Chat 工作台

```mermaid
flowchart TB
  subgraph App["Agent Desk / Chat"]
    direction LR

    subgraph Nav["左侧导航 64px"]
      N1["Chat"]
      N2["Trace"]
      N3["Memory"]
      N4["Skills"]
      N5["MCP"]
      N6["Settings"]
    end

    subgraph Main["中间主工作区"]
      T["顶部栏：当前模型 DeepSeek / Skill / 工作目录"]
      M["消息流：User / Agent / Tool Summary"]
      I["输入区：任务输入 + 运行按钮 + 附加上下文"]
    end

    subgraph Side["右侧执行侧栏 360px"]
      S1["Run 状态：Running / Done / Error"]
      S2["Tool Calls 时间线"]
      S3["Memory 命中"]
      S4["审批队列"]
    end
  end
```

### 6.2 Chat 页面线框图

```txt
┌──────────────────────────────────────────────────────────────────────────────┐
│ Agent Desk                                                                   │
├──────┬───────────────────────────────────────────────┬───────────────────────┤
│ Chat │ Model: DeepSeek V4 Flash   Skill: Researcher  │ Run Status            │
│Trace │ Workspace: /Users/mac/project                 │ ● Running             │
│Mem   ├───────────────────────────────────────────────┤                       │
│Skill │ User                                          │ Tool Timeline         │
│Tools │   总结这个项目，并指出潜在风险                 │ 1. read_file          │
│MCP   │                                               │    success            │
│Set   │ Agent                                         │ 2. mcp__search_docs   │
│      │   我会先读取 README 和 package.json...         │    running            │
│      │                                               │ 3. pending approval   │
│      │ Tool: read_file                               │                       │
│      │   path: README.md                             │ Memory Hits           │
│      │   result: 读取成功                             │ - 用户喜欢中文回答     │
│      │                                               │                       │
│      ├───────────────────────────────────────────────┤ Approval              │
│      │ 输入任务...                              Run  │ delete_file?          │
└──────┴───────────────────────────────────────────────┴───────────────────────┘
```

### 6.3 Trace 页面线框图

```txt
┌──────────────────────────────────────────────────────────────────────────────┐
│ Trace                                                                        │
├───────────────────────┬──────────────────────────────────────────────────────┤
│ Runs                  │ Run Detail                                           │
│                       │                                                      │
│ 2026-07-12 10:21      │ Input: 总结这个项目                                  │
│ Done                  │ Model: deepseek-v4-flash                             │
│ 8 tool calls          │ Skill: coder                                         │
│                       │ Duration: 18.4s                                      │
│ 2026-07-12 09:40      │                                                      │
│ Error                 │ Timeline                                             │
│ 3 tool calls          │ ┌ model_start                                        │
│                       │ ├ tool_call read_file README.md                      │
│ 2026-07-11 22:13      │ ├ tool_result success                                │
│ Done                  │ ├ tool_call npm test                                 │
│ 2 tool calls          │ ├ tool_result failed                                 │
│                       │ └ final                                              │
└───────────────────────┴──────────────────────────────────────────────────────┘
```

### 6.4 Skill 管理页面线框图

```txt
┌──────────────────────────────────────────────────────────────────────────────┐
│ Skills                                                                       │
├───────────────────────┬───────────────────────────────────┬──────────────────┤
│ Skill List            │ SKILL.md Editor                   │ Allowed Tools    │
│                       │                                   │                  │
│ ● researcher          │ # Researcher Skill                │ ☑ read_file      │
│   coder               │                                   │ ☑ mcp__search    │
│   writer              │ Rules:                            │ ☑ get_time       │
│   operator            │ - Prefer verified facts           │ ☐ delete_file    │
│                       │ - Mention uncertainty             │ ☐ write_file     │
│ + New Skill           │                                   │                  │
│                       │                                   │ Save             │
└───────────────────────┴───────────────────────────────────┴──────────────────┘
```

### 6.5 MCP 管理页面线框图

```txt
┌──────────────────────────────────────────────────────────────────────────────┐
│ MCP Servers                                                                  │
├──────────────────────────────┬───────────────────────────────────────────────┤
│ Servers                      │ Server Detail                                  │
│                              │                                               │
│ ● filesystem       running   │ Name: filesystem                              │
│   github           stopped   │ Command: npx                                  │
│   browser          error     │ Args: -y @modelcontextprotocol/server-files... │
│                              │ Env: ********                                  │
│ + Add Server                 │                                               │
│                              │ Discovered Tools                               │
│                              │ - mcp__read_file                               │
│                              │ - mcp__list_directory                          │
│                              │ - mcp__search_files                            │
│                              │                                               │
│                              │ Stop   Test Connection   Save                  │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

### 6.6 Settings 页面线框图

```txt
┌──────────────────────────────────────────────────────────────────────────────┐
│ Settings                                                                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ Model                                                                        │
│ Provider       [DeepSeek             v]                                      │
│ API Key        [••••••••••••••••••••••]  Test                                │
│ Base URL       [https://api.deepseek.com]                                    │
│ Model          [deepseek-v4-flash      v]                                    │
│                                                                              │
│ Runtime                                                                      │
│ Workspace      [/Users/mac/Documents/project]  Browse                        │
│ Max Steps      [10]                                                           │
│ Tool Timeout   [15000 ms]                                                     │
│                                                                              │
│ Security                                                                     │
│ High Risk Tools Require Approval     [on]                                    │
│ Allow File Write                    [off]                                     │
│ Allow Shell Commands                 [off]                                    │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. 核心交互流程

### 7.1 任务执行流程

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Renderer UI
  participant M as Electron Main
  participant R as Agent Runtime
  participant L as DeepSeek
  participant T as Tool/MCP

  U->>UI: 输入任务并点击 Run
  UI->>M: runTask(input, skill)
  M->>R: agent.run()
  R->>UI: emit run_start
  R->>L: createResponse(tools, instructions)
  L-->>R: function_call
  R->>UI: emit tool_call
  R->>T: execute tool
  T-->>R: tool result
  R->>UI: emit tool_result
  R->>L: send function_call_output
  L-->>R: final answer
  R->>UI: emit final
  UI-->>U: 展示最终回答
```

### 7.2 高风险工具审批流程

```mermaid
flowchart TD
  A["模型请求调用工具"] --> B{"工具风险等级"}
  B -->|low / medium| C["直接执行或记录后执行"]
  B -->|high| D["暂停 Run"]
  D --> E["弹出审批窗口"]
  E --> F{"用户选择"}
  F -->|Approve| G["执行工具"]
  F -->|Reject| H["返回 TOOL_REJECTED"]
  G --> I["结果回传模型"]
  H --> I
  I --> J["模型继续推理或结束"]
```

### 7.3 Memory 使用流程

```mermaid
flowchart LR
  A["用户输入任务"] --> B["Memory Search"]
  B --> C["命中用户偏好/项目事实"]
  C --> D["注入 Instructions"]
  D --> E["模型推理"]
  E --> F["任务结束"]
  F --> G{"是否生成摘要"}
  G -->|是| H["写入 Memory"]
  G -->|否| I["结束"]
```

### 7.4 MCP 工具发现流程

```mermaid
flowchart TD
  A["用户新增 MCP Server"] --> B["保存 command / args / env"]
  B --> C["启动 MCP Client"]
  C --> D{"连接成功？"}
  D -->|否| E["显示错误日志"]
  D -->|是| F["listTools"]
  F --> G["转换为 Runtime Tool"]
  G --> H["注册到 ToolRegistry"]
  H --> I["Chat 页面可调用"]
```

---

## 8. 页面交互细节

### 8.1 Chat 输入区

输入区支持：

```txt
普通文本任务
选择 Skill
选择模型
选择工作目录
附加文件
运行 / 停止
```

快捷键：

```txt
Enter：换行
Cmd/Ctrl + Enter：运行
Esc：停止当前任务
```

### 8.2 Tool Call 展示

每个 tool call 显示：

```txt
工具名
风险等级
参数 JSON
执行状态
耗时
返回结果
错误信息
```

状态：

```txt
pending
running
approval_required
success
failed
rejected
timeout
```

### 8.3 Approval 弹窗

弹窗内容：

```txt
工具名称
风险等级
调用参数
影响说明
Approve
Reject
Always allow this tool in current workspace
```

危险操作不允许默认回车确认，必须点击 `Approve`。

### 8.4 Trace 详情

Trace 详情页支持：

```txt
按时间线查看
按工具过滤
查看原始 JSON
复制错误信息
重新运行同一任务
导出 JSONL
```

### 8.5 Settings 保存策略

敏感信息：

```txt
API Key
MCP Env
认证 token
```

应保存到系统 Keychain 或加密本地存储。MVP 可以先保存到本地配置文件，但 UI 要明确标记风险。

---

## 9. 技术架构

### 9.1 推荐技术栈

MVP 推荐：

```txt
Electron
React
TypeScript
Vite
Tailwind CSS
lucide-react
SQLite 或 JSONL
现有 agent-runtime
DeepSeek API
@modelcontextprotocol/sdk
```

选择 Electron 的原因：

```txt
1. 和现有 TS/Node agent-runtime 最贴合
2. Node 工具、MCP、本地文件访问集成简单
3. 开发速度快
4. 适合第一版验证产品形态
```

后续如果需要更小包体和更强安全边界，可以评估 Tauri。

### 9.2 进程模型

```mermaid
flowchart LR
  subgraph Renderer["Renderer Process"]
    UI["React UI"]
  end

  subgraph Preload["Preload Bridge"]
    API["window.agent API"]
  end

  subgraph Main["Main Process"]
    IPC["IPC Handlers"]
    Runtime["Agent Runtime"]
    Store["Storage"]
    MCP["MCP Clients"]
  end

  UI --> API
  API --> IPC
  IPC --> Runtime
  Runtime --> Store
  Runtime --> MCP
  Runtime --> Model["DeepSeek API"]
```

### 9.3 IPC API 设计

Renderer 只调用安全 API：

```ts
window.agent.runTask({
  input: string,
  skill?: string,
  model?: string,
  workspace?: string
});

window.agent.stopRun(runId);

window.agent.onEvent((event) => {
  // run_start, tool_call, tool_result, final, error
});

window.agent.approveToolCall({
  runId,
  callId,
  approved: boolean
});
```

Preload 暴露：

```ts
contextBridge.exposeInMainWorld("agent", {
  runTask: (input) => ipcRenderer.invoke("agent:run-task", input),
  stopRun: (runId) => ipcRenderer.invoke("agent:stop-run", runId),
  approveToolCall: (input) => ipcRenderer.invoke("agent:approve-tool-call", input),
  onEvent: (handler) => ipcRenderer.on("agent:event", (_, event) => handler(event))
});
```

### 9.4 Runtime 事件协议

```ts
export type AgentEvent =
  | { type: "run_start"; runId: string; input: string }
  | { type: "model_start"; runId: string }
  | { type: "model_end"; runId: string; responseId: string }
  | { type: "tool_call"; runId: string; callId: string; name: string; args: unknown }
  | { type: "approval_required"; runId: string; callId: string; name: string; args: unknown }
  | { type: "tool_result"; runId: string; callId: string; result: unknown }
  | { type: "final"; runId: string; output: string }
  | { type: "error"; runId: string; message: string };
```

### 9.5 本地数据结构

```txt
app-data/
  config.json
  memory.sqlite
  traces/
    2026-07-12.jsonl
  skills/
    researcher/
      SKILL.md
      config.json
  mcp-servers.json
```

MVP 可以先用 JSON 文件，稳定后迁移 SQLite。

---

## 10. 权限与安全

### 10.1 工具风险等级

```txt
low：纯计算、读配置、当前时间
medium：读文件、网络查询、MCP 查询
high：写文件、删除文件、执行 shell、发送消息、修改数据库
```

### 10.2 默认策略

```txt
low：自动执行
medium：自动执行但记录 Trace
high：必须审批
```

### 10.3 工作目录沙箱

所有文件工具默认限制在当前 workspace 内：

```txt
允许：/Users/mac/project/**
禁止：/Users/mac/.ssh/**
禁止：/etc/**
禁止：路径穿越 ../
```

### 10.4 MCP 风险

MCP server 可以暴露强能力，因此需要：

```txt
显示 server command
显示 env
显示 discovered tools
支持禁用 server
支持禁用单个 MCP tool
高风险 MCP tool 也进入审批
```

---

## 11. MVP 开发计划

### 11.1 阶段一：桌面壳和 Chat

目标：

```txt
Electron + React + Vite 跑起来
主窗口布局完成
Chat 页面能输入任务
主进程能调用 agent-runtime
返回最终回答
```

产物：

```txt
agent-desktop/
  electron main/preload
  React UI
  runTask IPC
```

### 11.2 阶段二：执行过程可视化

目标：

```txt
Runtime 改成事件流
UI 实时展示 model_start/tool_call/tool_result/final
右侧 Tool Timeline 可用
```

### 11.3 阶段三：审批系统

目标：

```txt
高风险工具暂停
弹窗审批
Approve 后继续
Reject 后把 TOOL_REJECTED 返回模型
```

### 11.4 阶段四：Memory / Skill / Trace 页面

目标：

```txt
Memory 可查看和新增
Skill 可选择和编辑
Trace 可查看运行记录
```

### 11.5 阶段五：MCP 管理

目标：

```txt
新增 MCP server
测试连接
发现 tools
注册到 ToolRegistry
Chat 中可调用 MCP tools
```

---

## 12. 验收标准

### 12.1 功能验收

```txt
1. 用户可以配置 DeepSeek API Key
2. 用户可以发送任务并收到模型回答
3. Agent 可以调用至少 3 个本地工具
4. UI 可以显示工具调用过程
5. 高风险工具会弹窗审批
6. Reject 后工具不会执行
7. Memory 可以新增和展示
8. Skill 可以选择并影响 Agent 行为
9. Trace 可以查看完整运行记录
10. MCP server 可以配置并发现工具
```

### 12.2 体验验收

```txt
1. 用户能看懂 Agent 正在做什么
2. 工具失败原因能被清楚展示
3. 危险操作不会误触执行
4. 设置页能清楚解释模型和工作目录
5. Chat 页面不被调试信息淹没，但调试信息可展开
```

### 12.3 技术验收

```txt
1. Renderer 无 Node 直接权限
2. 文件工具限制在 workspace 内
3. API Key 不写入 Trace
4. Trace JSONL 可回放
5. Runtime 和 UI 解耦
6. MCP server 可启停
7. 构建产物可在 macOS 运行
```

---

## 13. 后续版本方向

### 13.1 V1.1

```txt
多会话管理
Run 重新执行
Trace 对比
导出报告
更多本地工具
```

### 13.2 V1.2

```txt
多模型路由
本地模型支持
向量记忆
网页抓取
浏览器自动化
```

### 13.3 V2.0

```txt
插件市场
工作流编排
多 Agent 协作
团队配置同步
权限模板
```

---

## 14. 推荐实施路线

建议先做 Electron 版：

```txt
现有 agent-runtime 已经是 TS/Node
Electron 主进程可以直接复用 runtime
MCP stdio server 集成简单
文件系统和本地工具调用简单
开发速度最快
```

MVP 推荐目录：

```txt
agent-desktop/
  package.json
  electron/
    main.ts
    preload.ts
  src/
    App.tsx
    pages/
      Chat.tsx
      Trace.tsx
      Memory.tsx
      Skills.tsx
      McpServers.tsx
      Settings.tsx
    components/
      AppShell.tsx
      ToolCallItem.tsx
      ApprovalDialog.tsx
      Timeline.tsx
  runtime/
    引用或复制 agent-runtime
```

第一版最关键的是：

```txt
Chat + Tool Timeline + Approval
```

只要这三个体验跑通，Agent 桌面端的产品骨架就成立。
