import { ToolRegistry } from "../tool-registry.js";
import { addNumbersTool, multiplyNumbersTool } from "./math.js";
import { getCurrentTimeTool } from "./time.js";
import { deleteFileTool, readFileTool } from "./files.js";
export declare function createBuiltinTools(): ToolRegistry;
export { addNumbersTool, multiplyNumbersTool, getCurrentTimeTool, readFileTool, deleteFileTool };
