import { randomUUID } from "node:crypto";
function toolCall(name, args) {
    return {
        type: "function_call",
        call_id: randomUUID(),
        name,
        arguments: JSON.stringify(args)
    };
}
function extractNumbers(input) {
    return [...input.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
}
function summarizeToolOutputs(outputs) {
    const parsed = outputs.map((item) => {
        try {
            return JSON.parse(item.output);
        }
        catch {
            return item.output;
        }
    });
    return parsed
        .map((item) => {
        if (item && typeof item === "object" && "result" in item)
            return `计算结果：${item.result}`;
        if (item && typeof item === "object" && "now" in item)
            return `当前时间：${item.now}`;
        if (item && typeof item === "object" && "hits" in item)
            return `MCP 查询结果：${item.hits.join("、")}`;
        if (item && typeof item === "object" && "content" in item)
            return `文件内容：${String(item.content).slice(0, 160)}`;
        if (item && typeof item === "object" && "error" in item)
            return `工具错误：${item.message}`;
        return JSON.stringify(item);
    })
        .join("\n");
}
export class ScriptedModelProvider {
    responseIndex = 0;
    async createResponse(input) {
        this.responseIndex += 1;
        const id = `scripted-${this.responseIndex}`;
        if (Array.isArray(input.input)) {
            const text = [
                "已完成工具调用，结果如下：",
                summarizeToolOutputs(input.input),
                "这是 scripted 模型生成的最终回答。切换到 DeepSeek Provider 后会由真实模型综合结果。"
            ].join("\n");
            return {
                id,
                outputText: text,
                output: [{ type: "message", text }]
            };
        }
        const text = input.input;
        const calls = [];
        const numbers = extractNumbers(text);
        if (/时间|几点|now|time/i.test(text)) {
            calls.push(toolCall("get_current_time", {}));
        }
        if ((/乘|乘以|\*|x/i.test(text) || /计算/.test(text)) && numbers.length >= 2) {
            calls.push(toolCall("multiply_numbers", { a: numbers[0], b: numbers[1] }));
        }
        else if ((/加|\+|sum|add/i.test(text) || /计算/.test(text)) && numbers.length >= 2) {
            calls.push(toolCall("add_numbers", { a: numbers[0], b: numbers[1] }));
        }
        if (/mcp|文档|搜索|查询/.test(text)) {
            calls.push(toolCall("mcp__search_docs", { query: text }));
        }
        if (/读取|读文件|read file/i.test(text)) {
            calls.push(toolCall("read_file", { path: "README.md" }));
        }
        if (/删除|delete/i.test(text)) {
            calls.push(toolCall("delete_file", { path: "./tmp/test.txt" }));
        }
        if (calls.length) {
            return {
                id,
                outputText: "",
                output: calls
            };
        }
        const outputText = `scripted 模型回答：${text}`;
        return {
            id,
            outputText,
            output: [{ type: "message", text: outputText }]
        };
    }
}
