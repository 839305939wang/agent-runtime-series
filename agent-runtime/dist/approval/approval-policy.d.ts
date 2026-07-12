import { Tool } from "../tools/tool.js";
export interface ApprovalPolicy {
    approve(input: {
        tool: Tool;
        args: unknown;
    }): Promise<boolean>;
}
export declare class AutoApprovalPolicy implements ApprovalPolicy {
    private mode;
    constructor(mode?: "allow" | "deny-high-risk");
    approve(input: {
        tool: Tool;
    }): Promise<boolean>;
}
