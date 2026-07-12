export class ApprovalManager {
    pending = new Map();
    async request(event) {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => {
                this.pending.delete(event.approvalId);
                resolve(false);
            }, 120_000);
            this.pending.set(event.approvalId, { resolve, timeout });
        });
    }
    resolve(approvalId, approved) {
        const pending = this.pending.get(approvalId);
        if (!pending)
            return;
        clearTimeout(pending.timeout);
        this.pending.delete(approvalId);
        pending.resolve(approved);
    }
}
