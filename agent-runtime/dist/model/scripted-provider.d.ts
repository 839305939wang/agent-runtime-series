import { ModelCreateInput, ModelProvider, ModelResponse } from "./model-provider.js";
export declare class ScriptedModelProvider implements ModelProvider {
    private responseIndex;
    createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
