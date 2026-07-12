import OpenAI from "openai";
import {
  FunctionCallOutput,
  ModelCreateInput,
  ModelProvider,
  ModelResponse
} from "./model-provider.js";

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

function toDeepSeekTools(tools?: unknown[]) {
  return tools?.map((tool: any) => {
    if (tool.function) return tool;
    return {
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    };
  });
}

function toolOutputsToMessages(outputs: FunctionCallOutput[]): ChatMessage[] {
  return outputs.map((output) => ({
    role: "tool",
    tool_call_id: output.call_id,
    content: output.output
  }));
}

export class DeepSeekModelProvider implements ModelProvider {
  private client: OpenAI;
  private histories = new Map<string, ChatMessage[]>();

  constructor(
    private options: {
      model: string;
      apiKey?: string;
      baseURL?: string;
    }
  ) {
    const apiKey = options.apiKey ?? process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error("DEEPSEEK_API_KEY is required when using the DeepSeek provider.");
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: options.baseURL ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com"
    });
  }

  async createResponse(input: ModelCreateInput): Promise<ModelResponse> {
    const messages: ChatMessage[] = input.previousResponseId
      ? [...(this.histories.get(input.previousResponseId) ?? [])]
      : [
          ...(input.instructions
            ? [{ role: "system" as const, content: input.instructions }]
            : []),
          { role: "user", content: String(input.input) }
        ];

    if (Array.isArray(input.input)) {
      messages.push(...toolOutputsToMessages(input.input));
    }

    const completion = await this.client.chat.completions.create({
      model: this.options.model,
      messages,
      tools: toDeepSeekTools(input.tools) as any,
      tool_choice: input.tools?.length ? "auto" : undefined
    });

    const message = completion.choices[0]?.message;
    if (!message) throw new Error("DeepSeek returned no message.");

    const output: ModelResponse["output"] =
      message.tool_calls?.map((toolCall: any) => ({
        type: "function_call" as const,
        call_id: toolCall.id,
        name: toolCall.function.name,
        arguments: toolCall.function.arguments || "{}"
      })) ?? [];

    if (!output.length) {
      output.push({
        type: "message" as const,
        text: message.content ?? ""
      });
    }

    const history = [
      ...messages,
      {
        role: "assistant" as const,
        content: message.content ?? null,
        tool_calls: message.tool_calls
      }
    ];

    this.histories.set(completion.id, history as ChatMessage[]);

    return {
      id: completion.id,
      outputText: message.content ?? "",
      output,
      raw: completion
    };
  }
}
