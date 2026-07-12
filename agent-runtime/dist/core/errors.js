export class AgentError extends Error {
    code;
    cause;
    constructor(message, code, cause) {
        super(message);
        this.code = code;
        this.cause = cause;
    }
}
export function safeJsonParse(value) {
    try {
        return JSON.parse(value);
    }
    catch (error) {
        throw new AgentError("Invalid JSON arguments from model.", "INVALID_TOOL_ARGUMENTS", error);
    }
}
