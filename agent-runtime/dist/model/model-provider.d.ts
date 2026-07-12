export type FunctionCall = {
    type: "function_call";
    call_id: string;
    name: string;
    arguments: string;
};
export type MessageOutput = {
    type: "message";
    text: string;
};
export type FunctionCallOutput = {
    type: "function_call_output";
    call_id: string;
    output: string;
};
export type ModelResponse = {
    id: string;
    outputText: string;
    output: Array<FunctionCall | MessageOutput>;
    raw?: unknown;
};
export type ModelCreateInput = {
    instructions?: string;
    input: string | FunctionCallOutput[];
    tools?: unknown[];
    previousResponseId?: string;
};
export interface ModelProvider {
    createResponse(input: ModelCreateInput): Promise<ModelResponse>;
}
