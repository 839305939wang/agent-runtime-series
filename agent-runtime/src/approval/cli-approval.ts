import readline from "node:readline/promises";
import { ApprovalPolicy } from "./approval-policy.js";
import { Tool } from "../tools/tool.js";

export class CliApprovalPolicy implements ApprovalPolicy {
  private rl: readline.Interface | null;

  constructor(rl?: readline.Interface) {
    this.rl = rl ?? null;
  }

  setReadline(rl: readline.Interface) {
    this.rl = rl;
  }

  async approve(input: { tool: Tool; args: unknown }) {
    if (input.tool.risk !== "high") return true;

    const rl =
      this.rl ??
      readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

    const answer = await rl.question(
      `\n⚠ High-risk tool: "${input.tool.name}"， Approve? [y/N] `
    );
    const lower = answer.trim().toLowerCase();

    if (!this.rl) rl.close();
    return lower === "y" || lower === "yes";
  }
}
