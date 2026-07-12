import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
const pathInput = z.object({
    path: z.string().min(1)
});
function resolveInsideCwd(cwd, requestedPath) {
    const resolved = path.resolve(cwd, requestedPath);
    const root = path.resolve(cwd);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
        throw new Error(`Path escapes workspace: ${requestedPath}`);
    }
    return resolved;
}
export const readFileTool = {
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
export const deleteFileTool = {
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
