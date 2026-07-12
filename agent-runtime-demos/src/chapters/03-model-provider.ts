import { createDemoModel, ModelProvider, printTitle } from "../shared/runtime.js";

class EchoModelProvider implements ModelProvider {
  async createResponse(input: { input: string | unknown[] }) {
    const text = `模型层收到输入：${typeof input.input === "string" ? input.input : "tool outputs"}`;
    return {
      id: "echo-1",
      outputText: text,
      output: [{ type: "message" as const, text }]
    };
  }
}

export async function runChapter03Demo() {
  printTitle("第 3 章 Demo：模型调用层");
  const model =
    process.env.DEMO_MODEL_PROVIDER === "deepseek" && process.env.DEEPSEEK_API_KEY
      ? createDemoModel([""], "chapter-03")
      : new EchoModelProvider();
  const response = await model.createResponse({
    input: "用一句话解释 Agent Runtime"
  });
  console.log(response.outputText);
}
