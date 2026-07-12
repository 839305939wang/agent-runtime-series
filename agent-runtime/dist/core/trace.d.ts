export type TraceEvent = {
    type: "run_start";
    runId: string;
    input: string;
    skill?: string;
    at: string;
} | {
    type: "model_start";
    runId: string;
    at: string;
} | {
    type: "model_end";
    runId: string;
    responseId: string;
    at: string;
} | {
    type: "tool_call";
    runId: string;
    name: string;
    args: unknown;
    at: string;
} | {
    type: "tool_result";
    runId: string;
    name: string;
    result: unknown;
    at: string;
} | {
    type: "error";
    runId: string;
    error: string;
    at: string;
} | {
    type: "final";
    runId: string;
    output: string;
    at: string;
};
export declare class TraceLogger {
    private dir;
    constructor(dir?: string);
    log(event: TraceEvent): Promise<void>;
    listFiles(): Promise<string[]>;
    read(file: string): Promise<string>;
}
