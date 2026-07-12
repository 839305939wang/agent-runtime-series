import { z } from "zod";
const binaryNumberInput = z.object({
    a: z.number(),
    b: z.number()
});
export const addNumbersTool = {
    name: "add_numbers",
    description: "Add two numbers.",
    risk: "low",
    parameters: {
        type: "object",
        properties: {
            a: { type: "number" },
            b: { type: "number" }
        },
        required: ["a", "b"],
        additionalProperties: false
    },
    async execute(args) {
        const input = binaryNumberInput.parse(args);
        return { result: input.a + input.b };
    }
};
export const multiplyNumbersTool = {
    name: "multiply_numbers",
    description: "Multiply two numbers.",
    risk: "low",
    parameters: {
        type: "object",
        properties: {
            a: { type: "number" },
            b: { type: "number" }
        },
        required: ["a", "b"],
        additionalProperties: false
    },
    async execute(args) {
        const input = binaryNumberInput.parse(args);
        return { result: input.a * input.b };
    }
};
