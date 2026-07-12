import OpenAI from "openai";
import { ModelCreateInput, ModelProvider, ModelResponse } from "./model-provider.js";

export class OpenAIModelProvider implements ModelProvider {
  private client: OpenAI;

  constructor(private options: { model: string }) {
    this.client = new OpenAI();
  }

  async createResponse(input: ModelCreateInput): Promise<ModelResponse> {
    const response = await this.client.responses.create({
      model: this.options.model,
      instructions: input.instructions,
      input: input.input as any,
      tools: input.tools as any,
      previous_response_id: input.previousResponseId
    });

    const output = response.output.map((item: any) => {
      if (item.type === "function_call") {
        return {
          type: "function_call" as const,
          call_id: item.call_id,
          name: item.name,
          arguments: item.arguments ?? "{}"
        };
      }

      return {
        type: "message" as const,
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
