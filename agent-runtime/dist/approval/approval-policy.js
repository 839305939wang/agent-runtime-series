export class AutoApprovalPolicy {
    mode;
    constructor(mode = "deny-high-risk") {
        this.mode = mode;
    }
    async approve(input) {
        if (this.mode === "allow")
            return true;
        return input.tool.risk !== "high";
    }
}
