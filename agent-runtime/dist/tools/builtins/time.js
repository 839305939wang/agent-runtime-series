export const getCurrentTimeTool = {
    name: "get_current_time",
    description: "Get the current local time as an ISO string.",
    risk: "low",
    parameters: {
        type: "object",
        properties: {},
        additionalProperties: false
    },
    async execute() {
        return { now: new Date().toISOString() };
    }
};
