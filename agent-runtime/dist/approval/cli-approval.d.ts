import { ApprovalPolicy } from "./approval-policy.js";
import { Tool } from "../tools/tool.js";
export declare class CliApprovalPolicy implements ApprovalPolicy {
    approve(input: {
        tool: Tool;
        args: unknown;
    }): Promise<boolean>;
}
