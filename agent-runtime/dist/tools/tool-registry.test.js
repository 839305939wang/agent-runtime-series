import { describe, expect, it } from "vitest";
import { addNumbersTool } from "./builtins/math.js";
import { ToolRegistry } from "./tool-registry.js";
describe("ToolRegistry", () => {
    it("executes a registered tool", async () => {
        const registry = new ToolRegistry();
        registry.register(addNumbersTool);
        await expect(registry.execute("add_numbers", { a: 2, b: 3 }, { cwd: process.cwd() })).resolves.toEqual({ result: 5 });
    });
});
