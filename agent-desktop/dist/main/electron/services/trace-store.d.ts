import type { AgentEvent, TraceRunSummary } from "../../shared/types.js";
export declare class TraceStore {
    private events;
    add(event: AgentEvent): void;
    listRuns(): TraceRunSummary[];
    getRun(runId: string): AgentEvent[];
}
