import { contextBridge, ipcRenderer } from "electron";
const api = {
    runTask: (input) => ipcRenderer.invoke("agent:run-task", input),
    approveToolCall: (input) => ipcRenderer.invoke("agent:approve-tool-call", input),
    onEvent: (handler) => {
        const listener = (_, event) => handler(event);
        ipcRenderer.on("agent:event", listener);
        return () => ipcRenderer.removeListener("agent:event", listener);
    },
    getConfig: () => ipcRenderer.invoke("config:get"),
    updateConfig: (input) => ipcRenderer.invoke("config:update", input),
    listTools: () => ipcRenderer.invoke("tools:list"),
    listSkills: () => ipcRenderer.invoke("skills:list"),
    getSkill: (name) => ipcRenderer.invoke("skills:get", name),
    saveSkill: (skill) => ipcRenderer.invoke("skills:save", skill),
    listMemories: () => ipcRenderer.invoke("memory:list"),
    addMemory: (input) => ipcRenderer.invoke("memory:add", input),
    deleteMemory: (id) => ipcRenderer.invoke("memory:delete", id),
    listTraceRuns: () => ipcRenderer.invoke("trace:list-runs"),
    getTraceRun: (runId) => ipcRenderer.invoke("trace:get-run", runId),
    listMcpServers: () => ipcRenderer.invoke("mcp:list"),
    updateMcpServer: (server) => ipcRenderer.invoke("mcp:update", server)
};
contextBridge.exposeInMainWorld("agent", api);
