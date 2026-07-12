import readline from "node:readline/promises";
export class CliApprovalPolicy {
    async approve(input) {
        if (input.tool.risk !== "high")
            return true;
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        const answer = await rl.question(`Approve high-risk tool ${input.tool.name} with ${JSON.stringify(input.args)}? y/N `);
        rl.close();
        return answer.trim().toLowerCase() === "y";
    }
}
