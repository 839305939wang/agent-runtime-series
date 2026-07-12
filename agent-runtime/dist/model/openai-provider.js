import OpenAI from "openai";
export class OpenAIModelProvider {
    options;
    client;
    constructor(options) {
        this.options = options;
        this.client = new OpenAI();
    }
    async createResponse(input) {
        const response = await this.client.responses.create({
            model: this.options.model,
            instructions: input.instructions,
            input: input.input,
            tools: input.tools,
            previous_response_id: input.previousResponseId
        });
        const output = response.output.map((item) => {
            if (item.type === "function_call") {
                return {
                    type: "function_call",
                    call_id: item.call_id,
                    name: item.name,
                    arguments: item.arguments ?? "{}"
                };
            }
            return {
                type: "message",
                text: response.output_text
            };
        });
        return {
            id: response.id,
            outputText: response.output_text,
            output,
            raw: response
        };
    }
}
