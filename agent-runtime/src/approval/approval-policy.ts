import { Tool } from "../tools/tool.js";

export interface ApprovalPolicy {
  approve(input: { tool: Tool; args: unknown }): Promise<boolean>;
}

export class AutoApprovalPolicy implements ApprovalPolicy {
  constructor(private mode: "allow" | "deny-high-risk" = "deny-high-risk") {}

  async approve(input: { tool: Tool }) {
    if (this.mode === "allow") return true;
    return input.tool.risk !== "high";
  }
}
