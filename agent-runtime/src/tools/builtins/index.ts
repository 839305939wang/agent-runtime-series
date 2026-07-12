import { ToolRegistry } from "../tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./math.js";
import { getCurrentTimeTool } from "./time.js";
import { deleteFileTool, listDirectoryTool, readFileTool, writeFileTool } from "./files.js";

export function createBuiltinTools() {
  const registry = new ToolRegistry();
  registry.registerMany([
    addNumbersTool,
    multiplyNumbersTool,
    getCurrentTimeTool,
    readFileTool,
    writeFileTool,
    deleteFileTool,
    listDirectoryTool
  ]);
  return registry;
}

export { addNumbersTool, multiplyNumbersTool, getCurrentTimeTool, readFileTool, writeFileTool, deleteFileTool, listDirectoryTool };
