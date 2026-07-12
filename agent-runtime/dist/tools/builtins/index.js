import { ToolRegistry } from "../tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./math.js";
import { getCurrentTimeTool } from "./time.js";
import { deleteFileTool, readFileTool } from "./files.js";
export function createBuiltinTools() {
    const registry = new ToolRegistry();
    registry.registerMany([
        addNumbersTool,
        multiplyNumbersTool,
        getCurrentTimeTool,
        readFileTool,
        deleteFileTool
    ]);
    return registry;
}
export { addNumbersTool, multiplyNumbersTool, getCurrentTimeTool, readFileTool, deleteFileTool };
