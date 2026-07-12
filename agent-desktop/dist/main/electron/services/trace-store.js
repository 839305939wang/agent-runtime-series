export class TraceStore {
    events = [];
    add(event) {
        this.events.push(event);
    }
    listRuns() {
        const runs = new Map();
        for (const event of this.events) {
            if (event.type === "run_start") {
                runs.set(event.runId, {
                    runId: event.runId,
                    input: event.input,
                    status: "running",
                    startedAt: event.at,
                    toolCalls: 0
                });
            }
            const run = runs.get(event.runId);
            if (!run)
                continue;
            if (event.type === "tool_call")
                run.toolCalls += 1;
            if (event.type === "final")
                run.status = "success";
            if (event.type === "error")
                run.status = "error";
        }
        return [...runs.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    }
    getRun(runId) {
        return this.events.filter((event) => event.runId === runId);
    }
}
