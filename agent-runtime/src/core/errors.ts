export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public cause?: unknown
  ) {
    super(message);
  }
}

export function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new AgentError("Invalid JSON arguments from model.", "INVALID_TOOL_ARGUMENTS", error);
  }
}
