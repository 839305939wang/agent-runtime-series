export declare class AgentError extends Error {
    code: string;
    cause?: unknown;
    constructor(message: string, code: string, cause?: unknown);
}
export declare function safeJsonParse(value: string): any;
