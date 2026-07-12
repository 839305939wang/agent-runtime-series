## 第 1 章：Agent Runtime 的核心概念

### 1.1 什么是 Agent

Agent 是一个可以根据目标自主选择行动的软件系统。

在大模型时代，一个 Agent 通常包括：

```txt
大模型
上下文
工具
记忆
执行循环
安全约束
```

普通聊天机器人是：

```txt
用户输入 -> 模型回答
```

Agent 是：

```txt
用户输入
 -> 模型分析
 -> 判断是否需要工具
 -> 调用工具
 -> 读取工具结果
 -> 再次推理
 -> 继续调用工具或给出最终答案
```

### 1.2 什么是 Runtime

Runtime 是真正负责执行的部分。

模型本身不能真的访问数据库、读文件、发请求、调用 API。模型只能说：

```json
{
  "tool": "get_weather",
  "arguments": {
    "city": "Shanghai"
  }
}
```

真正执行 `get_weather` 的，是你的 Agent Runtime。

所以：

```txt
Model = 决策者
Runtime = 执行者
Tool = 可执行能力
```

### 1.3 Tool 是什么

Tool 是暴露给模型调用的函数。

一个 Tool 至少包含：

```txt
name
description
parameters schema
execute function
risk level
```

例如：

```txt
name: add_numbers
description: Add two numbers
parameters: { a: number, b: number }
execute: 返回 a + b
```

### 1.4 Skill 是什么

Skill 是可复用的能力包。

它通常包含：

```txt
说明文档
任务策略
可用工具范围
示例
约束
领域知识
```

例如一个 `researcher` skill：

```txt
你是研究型 agent
优先验证事实
回答时标注不确定性
可以使用 search_docs、read_file 等工具
```

Skill 不等于 Tool。

```txt
Tool = 能做什么
Skill = 什么时候、如何、以什么风格做
```

### 1.5 MCP 是什么

MCP，全称 Model Context Protocol，是一种让外部服务把工具、资源、上下文暴露给 Agent 的协议。

你可以把 MCP 理解成：

```txt
外部工具服务器标准接口
```

例如：

```txt
GitHub MCP
FileSystem MCP
Database MCP
Browser MCP
Slack MCP
Notion MCP
```

Agent Runtime 可以连接 MCP server，把 MCP 工具转成模型可调用的 tools。

### 1.6 一个完整 Agent Loop

核心流程如下：

```txt
1. 用户输入任务
2. Runtime 加载 skill、memory、tool 列表
3. Runtime 请求模型
4. 模型返回自然语言或 tool call
5. 如果是 tool call，Runtime 执行工具
6. Runtime 把工具结果发回模型
7. 模型继续推理
8. 重复直到最终回答
```

伪代码：

```ts
while (step < maxSteps) {
  const response = await model.generate(context);

  if (response.hasToolCalls()) {
    const results = await executeTools(response.toolCalls);
    context.addToolResults(results);
    continue;
  }

  return response.finalText;
}
```
