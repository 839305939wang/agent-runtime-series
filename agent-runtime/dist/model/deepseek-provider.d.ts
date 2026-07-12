import { ModelCreateInput, ModelProvider, ModelResponse } from "./model-provider.js";
export declare class DeepSeekModelProvider implements ModelProvider {
    private options;
    private client;
    private histories;
    constructor(options: {
        model: string;
        apiKey?: string;
        baseURL?: string;
    });
    createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
