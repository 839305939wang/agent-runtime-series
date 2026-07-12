import { contextBridge, ipcRenderer } from "electron";
import type {
  AddMemoryInput,
  AgentApi,
  AgentEvent,
  AppConfig,
  ApproveToolCallInput,
  McpServerConfig,
  RunTaskInput,
  SkillSummary
} from "../shared/types.js";

const api: AgentApi = {
  runTask: (input: RunTaskInput) => ipcRenderer.invoke("agent:run-task", input),
  approveToolCall: (input: ApproveToolCallInput) => ipcRenderer.invoke("agent:approve-tool-call", input),
  onEvent: (handler: (event: AgentEvent) => void) => {
    const listener = (_: Electron.IpcRendererEvent, event: AgentEvent) => handler(event);
    ipcRenderer.on("agent:event", listener);
    return () => ipcRenderer.removeListener("agent:event", listener);
  },
  getConfig: () => ipcRenderer.invoke("config:get"),
  updateConfig: (input: Partial<AppConfig>) => ipcRenderer.invoke("config:update", input),
  listTools: () => ipcRenderer.invoke("tools:list"),
  listSkills: () => ipcRenderer.invoke("skills:list"),
  getSkill: (name: string) => ipcRenderer.invoke("skills:get", name),
  saveSkill: (skill: SkillSummary) => ipcRenderer.invoke("skills:save", skill),
  listMemories: () => ipcRenderer.invoke("memory:list"),
  addMemory: (input: AddMemoryInput) => ipcRenderer.invoke("memory:add", input),
  deleteMemory: (id: string) => ipcRenderer.invoke("memory:delete", id),
  listTraceRuns: () => ipcRenderer.invoke("trace:list-runs"),
  getTraceRun: (runId: string) => ipcRenderer.invoke("trace:get-run", runId),
  listMcpServers: () => ipcRenderer.invoke("mcp:list"),
  updateMcpServer: (server: McpServerConfig) => ipcRenderer.invoke("mcp:update", server)
};

contextBridge.exposeInMainWorld("agent", api);
