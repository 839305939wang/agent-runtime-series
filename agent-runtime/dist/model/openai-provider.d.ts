import { ModelCreateInput, ModelProvider, ModelResponse } from "./model-provider.js";
export declare class OpenAIModelProvider implements ModelProvider {
    private options;
    private client;
    constructor(options: {
        model: string;
    });
    createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
