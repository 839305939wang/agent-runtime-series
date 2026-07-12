## 第 15 章：测试你的 Runtime

### 15.1 测试 Tool

创建：

```txt
src/tools/builtins/math.test.ts
```

```ts
import { describe, expect, it } from "vitest";
import { addNumbersTool } from "./math.js";

describe("addNumbersTool", () => {
  it("adds two numbers", async () => {
    const result = await addNumbersTool.execute({
      a: 2,
      b: 3
    });

    expect(result).toEqual({
      result: 5
    });
  });
});
```

### 15.2 测试 ToolRegistry

```ts
import { describe, expect, it } from "vitest";
import { ToolRegistry } from "../tool-registry.js";
import { addNumbersTool } from "./math.js";

describe("ToolRegistry", () => {
  it("executes registered tool", async () => {
    const registry = new ToolRegistry();

    registry.register(addNumbersTool);

    const result = await registry.execute("add_numbers", {
      a: 1,
      b: 2
    });

    expect(result).toEqual({
      result: 3
    });
  });
});
```

### 15.3 测试 SkillLoader

```ts
import { describe, expect, it } from "vitest";
import { SkillLoader } from "./skill-loader.js";

describe("SkillLoader", () => {
  it("loads researcher skill", async () => {
    const loader = new SkillLoader();

    const skill = await loader.load("researcher");

    expect(skill.name).toBe("researcher");
    expect(skill.instructions).toContain("Researcher");
  });
});
```

本章验收：

```txt
核心模块可以独立测试。
Tool、Skill、Memory 不依赖真实模型也能测。
```
