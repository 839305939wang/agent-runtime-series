import type { AgentEvent } from "../../shared/types.js";

type Pending = {
  resolve: (approved: boolean) => void;
  timeout: NodeJS.Timeout;
};

export class ApprovalManager {
  private pending = new Map<string, Pending>();

  async request(event: Extract<AgentEvent, { type: "approval_required" }>) {
    return new Promise<boolean>((resolve) => {
      const timeout = setTimeout(() => {
        this.pending.delete(event.approvalId);
        resolve(false);
      }, 120_000);

      this.pending.set(event.approvalId, { resolve, timeout });
    });
  }

  resolve(approvalId: string, approved: boolean) {
    const pending = this.pending.get(approvalId);
    if (!pending) return;
    clearTimeout(pending.timeout);
    this.pending.delete(approvalId);
    pending.resolve(approved);
  }
}
