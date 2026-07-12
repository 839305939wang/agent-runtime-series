import OpenAI from "openai";
function toDeepSeekTools(tools) {
    return tools?.map((tool) => {
        if (tool.function)
            return tool;
        return {
            type: "function",
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters
            }
        };
    });
}
function toolOutputsToMessages(outputs) {
    return outputs.map((output) => ({
        role: "tool",
        tool_call_id: output.call_id,
        content: output.output
    }));
}
export class DeepSeekModelProvider {
    options;
    client;
    histories = new Map();
    constructor(options) {
        this.options = options;
        const apiKey = options.apiKey ?? process.env.DEEPSEEK_API_KEY;
        if (!apiKey) {
            throw new Error("DEEPSEEK_API_KEY is required when using the DeepSeek provider.");
        }
        this.client = new OpenAI({
            apiKey,
            baseURL: options.baseURL ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com"
        });
    }
    async createResponse(input) {
        const messages = input.previousResponseId
            ? [...(this.histories.get(input.previousResponseId) ?? [])]
            : [
                ...(input.instructions
                    ? [{ role: "system", content: input.instructions }]
                    : []),
                { role: "user", content: String(input.input) }
            ];
        if (Array.isArray(input.input)) {
            messages.push(...toolOutputsToMessages(input.input));
        }
        const completion = await this.client.chat.completions.create({
            model: this.options.model,
            messages,
            tools: toDeepSeekTools(input.tools),
            tool_choice: input.tools?.length ? "auto" : undefined
        });
        const message = completion.choices[0]?.message;
        if (!message)
            throw new Error("DeepSeek returned no message.");
        const output = message.tool_calls?.map((toolCall) => ({
            type: "function_call",
            call_id: toolCall.id,
            name: toolCall.function.name,
            arguments: toolCall.function.arguments || "{}"
        })) ?? [];
        if (!output.length) {
            output.push({
                type: "message",
                text: message.content ?? ""
            });
        }
        const history = [
            ...messages,
            {
                role: "assistant",
                content: message.content ?? null,
                tool_calls: message.tool_calls
            }
        ];
        this.histories.set(completion.id, history);
        return {
            id: completion.id,
            outputText: message.content ?? "",
            output,
            raw: completion
        };
    }
}
