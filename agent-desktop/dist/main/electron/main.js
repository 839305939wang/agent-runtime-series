import path from "node:path";
import { fileURLToPath } from "node:url";
import { BrowserWindow, app, ipcMain } from "electron";
import { createBuiltinTools, loadMcpTools, MockMcpClient } from "agent-runtime";
import { ApprovalManager } from "./services/approval-manager.js";
import { ConfigService } from "./services/config-service.js";
import { DesktopAgentRunner } from "./services/desktop-agent-runner.js";
import { McpService } from "./services/mcp-service.js";
import { MemoryService } from "./services/memory-service.js";
import { SkillService } from "./services/skill-service.js";
import { TraceStore } from "./services/trace-store.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow;
const configService = new ConfigService();
const approvalManager = new ApprovalManager();
const traceStore = new TraceStore();
const memoryService = new MemoryService();
const skillService = new SkillService();
const mcpService = new McpService();
function emitToRenderer(event) {
    mainWindow?.webContents.send("agent:event", event);
}
const runner = new DesktopAgentRunner({
    approval: approvalManager,
    trace: traceStore,
    skills: skillService,
    memory: memoryService,
    emit: emitToRenderer
});
async function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 940,
        minWidth: 1180,
        minHeight: 760,
        title: "Agent Desk",
        titleBarStyle: "hiddenInset",
        backgroundColor: "#eff4f8",
        vibrancy: "under-window",
        visualEffectState: "active",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: false
        }
    });
    if (process.env.VITE_DEV_SERVER_URL) {
        await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    }
    else {
        await mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
    }
}
function registerIpc() {
    ipcMain.handle("agent:run-task", async (_, input) => {
        const config = await configService.get();
        return runner.run(input, config);
    });
    ipcMain.handle("agent:approve-tool-call", async (_, input) => {
        approvalManager.resolve(input.approvalId, input.approved);
    });
    ipcMain.handle("config:get", () => configService.get());
    ipcMain.handle("config:update", (_, input) => configService.update(input));
    ipcMain.handle("tools:list", async () => {
        const tools = createBuiltinTools();
        tools.registerMany(await loadMcpTools(new MockMcpClient()));
        return tools.list().map((tool) => ({
            name: tool.name,
            description: tool.description,
            risk: tool.risk,
            source: tool.name.startsWith("mcp__") ? "mcp" : "builtin",
            enabled: true
        }));
    });
    ipcMain.handle("skills:list", () => skillService.list());
    ipcMain.handle("skills:get", (_, name) => skillService.get(name));
    ipcMain.handle("skills:save", (_, skill) => skillService.save(skill));
    ipcMain.handle("memory:list", () => memoryService.list());
    ipcMain.handle("memory:add", (_, input) => memoryService.add(input));
    ipcMain.handle("memory:delete", (_, id) => memoryService.delete(id));
    ipcMain.handle("trace:list-runs", () => traceStore.listRuns());
    ipcMain.handle("trace:get-run", (_, runId) => traceStore.getRun(runId));
    ipcMain.handle("mcp:list", () => mcpService.list());
    ipcMain.handle("mcp:update", (_, server) => mcpService.update(server));
}
app.whenReady().then(async () => {
    registerIpc();
    await createWindow();
    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0)
            void createWindow();
    });
});
app.on("window-all-closed", () => {
    if (process.platform !== "darwin")
        app.quit();
});
