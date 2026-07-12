## 第 2 章：初始化 TypeScript + Node.js 项目

### 2.1 创建项目

```bash
mkdir agent-runtime
cd agent-runtime
npm init -y
```

### 2.2 安装依赖

```bash
npm i openai dotenv zod pino commander
npm i @modelcontextprotocol/sdk
npm i -D typescript tsx vitest @types/node
```

依赖说明：

```txt
openai：调用 OpenAI API
dotenv：加载环境变量
zod：运行时参数校验
pino：日志
commander：CLI 命令行
@modelcontextprotocol/sdk：MCP 客户端
typescript：TS 编译
tsx：直接运行 TS
vitest：测试
```

### 2.3 初始化 TypeScript

```bash
npx tsc --init
```

推荐 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

### 2.4 修改 package.json

```json
{
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "cli": "tsx src/cli.ts",
    "test": "vitest",
    "build": "tsc"
  }
}
```

### 2.5 配置 .env

```bash
OPENAI_API_KEY=你的_API_KEY
OPENAI_MODEL=gpt-5.4
```
