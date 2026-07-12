import { randomUUID } from "node:crypto";
import { z } from "zod";
import { safeJsonParse } from "./errors.js";
import { withTimeout } from "./timeout.js";
export class AgentRuntime {
    options;
    constructor(options) {
        this.options = options;
    }
    async run(input, runOptions) {
        const runId = randomUUID();
        const maxSteps = this.options.maxSteps ?? 10;
        const maxSameToolCalls = this.options.maxSameToolCalls ?? 3;
        const toolTimeoutMs = this.options.toolTimeoutMs ?? 15_000;
        const cwd = this.options.cwd ?? process.cwd();
        const memory = this.options.memory ? await this.options.memory.listRecent(8) : [];
        const toolRegistry = runOptions?.skill?.allowedTools
            ? this.options.tools.filterByNames(runOptions.skill.allowedTools)
            : this.options.tools;
        const instructions = [
            "You are a helpful agent.",
            "Use tools when they help. Do not invent tool results.",
            "If a tool returns an error, explain the issue or try a safer alternative.",
            runOptions?.skill?.instructions,
            memory.length ? `Relevant memory:\n${memory.map((item) => `- [${item.type}] ${item.content}`).join("\n")}` : undefined
        ]
            .filter(Boolean)
            .join("\n\n");
        await this.options.trace?.log({
            type: "run_start",
            runId,
            input,
            skill: runOptions?.skill?.name,
            at: new Date().toISOString()
        });
        await this.options.trace?.log({ type: "model_start", runId, at: new Date().toISOString() });
        let response = await this.options.model.createResponse({
            instructions,
            input,
            tools: toolRegistry.toModelTools()
        });
        await this.options.trace?.log({
            type: "model_end",
            runId,
            responseId: response.id,
            at: new Date().toISOString()
        });
        const callCounter = new Map();
        for (let step = 0; step < maxSteps; step++) {
            const toolCalls = response.output.filter((item) => item.type === "function_call");
            if (!toolCalls.length) {
                await this.options.trace?.log({
                    type: "final",
                    runId,
                    output: response.outputText,
                    at: new Date().toISOString()
                });
                return response.outputText;
            }
            const toolOutputs = [];
            for (const call of toolCalls) {
                let args;
                let result;
                try {
                    args = safeJsonParse(call.arguments || "{}");
                }
                catch (error) {
                    args = {};
                    result = {
                        error: true,
                        code: "INVALID_TOOL_ARGUMENTS",
                        message: error instanceof Error ? error.message : String(error)
                    };
                }
                await this.options.trace?.log({
                    type: "tool_call",
                    runId,
                    name: call.name,
                    args,
                    at: new Date().toISOString()
                });
                if (!result) {
                    try {
                        const count = callCounter.get(call.name) ?? 0;
                        if (count >= maxSameToolCalls) {
                            throw new Error(`Tool ${call.name} was called too many times.`);
                        }
                        callCounter.set(call.name, count + 1);
                        const tool = toolRegistry.get(call.name);
                        if (!tool)
                            throw new Error(`Unknown tool: ${call.name}`);
                        const approved = this.options.approval
                            ? await this.options.approval.approve({ tool, args })
                            : tool.risk !== "high";
                        if (!approved) {
                            result = {
                                error: true,
                                code: "TOOL_REJECTED",
                                message: `Tool call rejected: ${call.name}`
                            };
                        }
                        else {
                            result = await withTimeout(toolRegistry.execute(call.name, args, { cwd }), toolTimeoutMs, `Tool timed out: ${call.name}`);
                        }
                    }
                    catch (error) {
                        result = {
                            error: true,
                            code: error instanceof z.ZodError ? "INVALID_TOOL_INPUT" : "TOOL_FAILED",
                            message: error instanceof Error ? error.message : String(error)
                        };
                    }
                }
                await this.options.trace?.log({
                    type: "tool_result",
                    runId,
                    name: call.name,
                    result,
                    at: new Date().toISOString()
                });
                toolOutputs.push({
                    type: "function_call_output",
                    call_id: call.call_id,
                    output: JSON.stringify(result)
                });
            }
            await this.options.trace?.log({ type: "model_start", runId, at: new Date().toISOString() });
            response = await this.options.model.createResponse({
                instructions,
                previousResponseId: response.id,
                input: toolOutputs,
                tools: toolRegistry.toModelTools()
            });
            await this.options.trace?.log({
                type: "model_end",
                runId,
                responseId: response.id,
                at: new Date().toISOString()
            });
        }
        const message = "Agent exceeded max steps.";
        await this.options.trace?.log({ type: "error", runId, error: message, at: new Date().toISOString() });
        throw new Error(message);
    }
}
