import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { Tool } from "../tool.js";

const pathInput = z.object({
  path: z.string().min(1)
});

function resolveInsideCwd(cwd: string, requestedPath: string) {
  const resolved = path.resolve(cwd, requestedPath);
  const root = path.resolve(cwd);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error(`Path escapes workspace: ${requestedPath}`);
  }
  return resolved;
}

export const readFileTool: Tool = {
  name: "read_file",
  description: "Read a UTF-8 file from the current workspace.",
  risk: "medium",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string" }
    },
    required: ["path"],
    additionalProperties: false
  },
  async execute(args, context) {
    const input = pathInput.parse(args);
    const filePath = resolveInsideCwd(context.cwd, input.path);
    const content = await fs.readFile(filePath, "utf8");
    return { path: input.path, content };
  }
};

export const deleteFileTool: Tool = {
  name: "delete_file",
  description: "Delete a file from the current workspace. High-risk and requires approval.",
  risk: "high",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string" }
    },
    required: ["path"],
    additionalProperties: false
  },
  async execute(args, context) {
    const input = pathInput.parse(args);
    const filePath = resolveInsideCwd(context.cwd, input.path);
    await fs.unlink(filePath);
    return { deleted: input.path };
  }
};

const writeFileInput = z.object({
  path: z.string().min(1),
  content: z.string()
});

export const writeFileTool: Tool = {
  name: "write_file",
  description: "Write UTF-8 text content to a file in the current workspace. Creates parent directories if needed. High-risk and requires approval.",
  risk: "high",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string" },
      content: { type: "string" }
    },
    required: ["path", "content"],
    additionalProperties: false
  },
  async execute(args, context) {
    const input = writeFileInput.parse(args);
    const filePath = resolveInsideCwd(context.cwd, input.path);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, input.content, "utf8");
    return { written: input.path };
  }
};

const listDirInput = z.object({
  path: z.string().optional()
});

export const listDirectoryTool: Tool = {
  name: "list_directory",
  description: "List files and directories in the current workspace. Returns names and types (file/directory).",
  risk: "low",
  parameters: {
    type: "object",
    properties: {
      path: { type: "string" }
    },
    additionalProperties: false
  },
  async execute(args, context) {
    const input = listDirInput.parse(args);
    const dirPath = input.path
      ? resolveInsideCwd(context.cwd, input.path)
      : resolveInsideCwd(context.cwd, ".");
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    return {
      path: input.path ?? ".",
      entries: entries.map((entry) => ({
        name: entry.name,
        type: entry.isDirectory() ? "directory" : entry.isFile() ? "file" : "other"
      }))
    };
  }
};
