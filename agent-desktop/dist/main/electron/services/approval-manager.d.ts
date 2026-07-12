import type { AgentEvent } from "../../shared/types.js";
export declare class ApprovalManager {
    private pending;
    request(event: Extract<AgentEvent, {
        type: "approval_required";
    }>): Promise<boolean>;
    resolve(approvalId: string, approved: boolean): void;
}
