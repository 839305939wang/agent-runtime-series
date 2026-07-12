import { useEffect, useMemo, useState } from "react";
import {
  Bot,
  Brain,
  Check,
  ChevronRight,
  Clock,
  Database,
  FileText,
  KeyRound,
  MemoryStick,
  MessageSquare,
  Play,
  Plus,
  Search,
  Server,
  Settings,
  ShieldAlert,
  Sparkles,
  TerminalSquare,
  Trash2,
  Wrench,
  X
} from "lucide-react";
import type {
  AgentEvent,
  AppConfig,
  McpServerConfig,
  MemoryItem,
  SkillSummary,
  ToolSummary,
  TraceRunSummary
} from "../shared/types.js";

type Page = "chat" | "trace" | "memory" | "skills" | "tools" | "mcp" | "settings";

type Message = {
  id: string;
  role: "user" | "agent";
  content: string;
};

const nav = [
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "trace", label: "Trace", icon: FileText },
  { id: "memory", label: "Memory", icon: MemoryStick },
  { id: "skills", label: "Skills", icon: Brain },
  { id: "tools", label: "Tools", icon: Wrench },
  { id: "mcp", label: "MCP", icon: Server },
  { id: "settings", label: "Settings", icon: Settings }
] as const;

function eventTime(event: { at: string }) {
  return new Date(event.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function statusClass(status?: string) {
  if (status === "success" || status === "connected") return "success";
  if (status === "error" || status === "failed") return "danger";
  if (status === "running") return "running";
  if (status === "stopped") return "muted";
  return "warning";
}

function formatJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function App() {
  const [page, setPage] = useState<Page>("chat");
  const [config, setConfig] = useState<AppConfig>();
  const [tools, setTools] = useState<ToolSummary[]>([]);
  const [skills, setSkills] = useState<SkillSummary[]>([]);
  const [selectedSkill, setSelectedSkill] = useState("researcher");
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [traceRuns, setTraceRuns] = useState<TraceRunSummary[]>([]);
  const [selectedRun, setSelectedRun] = useState<string>();
  const [traceEvents, setTraceEvents] = useState<AgentEvent[]>([]);
  const [mcpServers, setMcpServers] = useState<McpServerConfig[]>([]);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [task, setTask] = useState("现在几点？顺便算一下 128 * 37");
  const [running, setRunning] = useState(false);
  const [approval, setApproval] = useState<Extract<AgentEvent, { type: "approval_required" }> | undefined>();

  async function refreshAll() {
    const [nextConfig, nextTools, nextSkills, nextMemories, nextRuns, nextMcp] = await Promise.all([
      window.agent.getConfig(),
      window.agent.listTools(),
      window.agent.listSkills(),
      window.agent.listMemories(),
      window.agent.listTraceRuns(),
      window.agent.listMcpServers()
    ]);
    setConfig(nextConfig);
    setTools(nextTools);
    setSkills(nextSkills);
    setMemories(nextMemories);
    setTraceRuns(nextRuns);
    setMcpServers(nextMcp);
  }

  useEffect(() => {
    void refreshAll();
    return window.agent.onEvent((event) => {
      setEvents((current) => [...current, event]);
      if (event.type === "run_start") setRunning(true);
      if (event.type === "approval_required") setApproval(event);
      if (event.type === "final") {
        setRunning(false);
        setMessages((current) => [...current, { id: event.runId + "-final", role: "agent", content: event.output }]);
        void refreshAll();
      }
      if (event.type === "error") {
        setRunning(false);
        setMessages((current) => [...current, { id: event.runId + "-error", role: "agent", content: event.message }]);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedRun) return;
    window.agent.getTraceRun(selectedRun).then(setTraceEvents).catch(() => setTraceEvents([]));
  }, [selectedRun]);

  async function runTask() {
    if (!task.trim()) return;
    setEvents([]);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content: task }]);
    setRunning(true);
    await window.agent.runTask({ input: task, skill: selectedSkill });
  }

  async function answerApproval(approved: boolean) {
    if (!approval) return;
    await window.agent.approveToolCall({ approvalId: approval.approvalId, approved });
    setApproval(undefined);
  }

  const toolEvents = events.filter(
    (event) => event.type === "tool_call" || event.type === "tool_result" || event.type === "approval_required"
  );

  return (
    <div className="desktop-bg">
      <div className="app-window">
        <aside className="sidebar">
          <div className="traffic">
            <span className="red" />
            <span className="amber" />
            <span className="green" />
          </div>
          <div className="brand">
            <div className="brand-icon">
              <Bot size={17} />
            </div>
            <span>Agent Desk</span>
          </div>
          <nav>
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={page === item.id ? "nav-item active" : "nav-item"}
                  onClick={() => setPage(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="account">
            <div className="avatar">AD</div>
            <div>
              <strong>Local User</strong>
              <span>{config?.model.provider === "deepseek" ? "DeepSeek" : "Scripted"}</span>
            </div>
          </div>
        </aside>

        <main className="main-shell">
          {page === "chat" && (
            <ChatPage
              config={config}
              skills={skills}
              selectedSkill={selectedSkill}
              setSelectedSkill={setSelectedSkill}
              task={task}
              setTask={setTask}
              runTask={runTask}
              running={running}
              messages={messages}
              events={events}
              toolEvents={toolEvents}
            />
          )}
          {page === "trace" && (
            <TracePage
              runs={traceRuns}
              selectedRun={selectedRun}
              setSelectedRun={setSelectedRun}
              events={traceEvents}
            />
          )}
          {page === "memory" && <MemoryPage memories={memories} refresh={refreshAll} />}
          {page === "skills" && <SkillsPage skills={skills} tools={tools} refresh={refreshAll} />}
          {page === "tools" && <ToolsPage tools={tools} />}
          {page === "mcp" && <McpPage servers={mcpServers} refresh={refreshAll} />}
          {page === "settings" && config && <SettingsPage config={config} setConfig={setConfig} />}
        </main>
      </div>
      {approval && <ApprovalDialog event={approval} onReject={() => answerApproval(false)} onApprove={() => answerApproval(true)} />}
    </div>
  );
}

function ChatPage(props: {
  config?: AppConfig;
  skills: SkillSummary[];
  selectedSkill: string;
  setSelectedSkill: (value: string) => void;
  task: string;
  setTask: (value: string) => void;
  runTask: () => void;
  running: boolean;
  messages: Message[];
  events: AgentEvent[];
  toolEvents: AgentEvent[];
}) {
  const lastRun = [...props.events].reverse().find((event: AgentEvent) => event.type === "run_start");
  return (
    <div className="page chat-grid">
      <section className="glass-panel chat-main">
        <header className="page-header">
          <div>
            <h1>Chat Workbench</h1>
            <p>Model: {props.config?.model.provider ?? "scripted"} · Workspace: {props.config?.runtime.workspace}</p>
          </div>
          <select value={props.selectedSkill} onChange={(event) => props.setSelectedSkill(event.target.value)}>
            {props.skills.map((skill) => (
              <option key={skill.name} value={skill.name}>
                {skill.name}
              </option>
            ))}
          </select>
        </header>
        <div className="messages">
          {props.messages.length === 0 && (
            <div className="empty-state">
              <Sparkles size={28} />
              <h2>Ask Agent Desk to work with your local tools.</h2>
              <p>Try a calculation, a document query, or a high-risk action to see approvals.</p>
            </div>
          )}
          {props.messages.map((message) => (
            <div key={message.id} className={`message ${message.role}`}>
              <div className="message-avatar">{message.role === "user" ? "You" : "AD"}</div>
              <div className="bubble">{message.content}</div>
            </div>
          ))}
        </div>
        <div className="composer">
          <button className="icon-btn" aria-label="add context">
            <Plus size={17} />
          </button>
          <textarea value={props.task} onChange={(event) => props.setTask(event.target.value)} />
          <button className="run-btn" onClick={props.runTask} disabled={props.running}>
            <Play size={16} />
            {props.running ? "Running" : "Run"}
          </button>
        </div>
      </section>
      <aside className="glass-panel inspector">
        <header className="inspector-header">
          <div>
            <h2>Live Run</h2>
            <span className={`status-dot ${props.running ? "running" : "muted"}`}>{props.running ? "Running" : "Idle"}</span>
          </div>
          <Clock size={16} />
        </header>
        <div className="meta-row">
          <span>Run ID</span>
          <code>{lastRun?.runId.slice(0, 8) ?? "none"}</code>
        </div>
        <h3>Tool Timeline</h3>
        <div className="timeline">
          {props.toolEvents.map((event, index) => (
            <TimelineItem key={`${event.type}-${index}`} event={event} />
          ))}
          {!props.toolEvents.length && <p className="muted-text">No tool calls yet.</p>}
        </div>
      </aside>
    </div>
  );
}

function TimelineItem({ event }: { event: AgentEvent }) {
  const tone =
    event.type === "tool_result"
      ? "success"
      : event.type === "approval_required"
        ? "danger"
        : event.type === "tool_call"
          ? "running"
          : "muted";
  return (
    <div className="timeline-item">
      <span className={`timeline-dot ${tone}`} />
      <div>
        <strong>{event.type === "tool_call" || event.type === "tool_result" || event.type === "approval_required" ? event.name : event.type}</strong>
        <span>{eventTime(event)}</span>
        {"args" in event && <code>{JSON.stringify(event.args).slice(0, 90)}</code>}
        {"result" in event && <code>{JSON.stringify(event.result).slice(0, 90)}</code>}
      </div>
    </div>
  );
}

function ApprovalDialog({
  event,
  onReject,
  onApprove
}: {
  event: Extract<AgentEvent, { type: "approval_required" }>;
  onReject: () => void;
  onApprove: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <div className="approval-modal glass-panel">
        <ShieldAlert size={42} className="danger-icon" />
        <h2>Approval Required</h2>
        <p>The following high-risk tool requires your approval to continue.</p>
        <div className="danger-box">
          <div className="meta-row">
            <span>Tool</span>
            <code>{event.name}</code>
          </div>
          <pre>{formatJson(event.args)}</pre>
        </div>
        <div className="modal-actions">
          <button className="secondary-btn" onClick={onReject}>
            <X size={16} />
            Reject
          </button>
          <button className="danger-btn" onClick={onApprove}>
            <Check size={16} />
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}

function TracePage(props: {
  runs: TraceRunSummary[];
  selectedRun?: string;
  setSelectedRun: (runId: string) => void;
  events: AgentEvent[];
}) {
  return (
    <div className="page split-page">
      <section className="glass-panel list-pane">
        <header className="pane-header">
          <h1>Trace</h1>
          <Search size={16} />
        </header>
        {props.runs.map((run) => (
          <button
            key={run.runId}
            className={props.selectedRun === run.runId ? "run-row active" : "run-row"}
            onClick={() => props.setSelectedRun(run.runId)}
          >
            <div>
              <strong>Run #{run.runId.slice(0, 6)}</strong>
              <span>{run.input}</span>
            </div>
            <span className={`pill ${statusClass(run.status)}`}>{run.status}</span>
          </button>
        ))}
      </section>
      <section className="glass-panel detail-pane">
        <header className="page-header">
          <div>
            <h1>Run Detail</h1>
            <p>{props.selectedRun ?? "Select a run to inspect events."}</p>
          </div>
        </header>
        <div className="event-list">
          {props.events.map((event, index) => (
            <div key={index} className="event-row">
              <span className={`timeline-dot ${event.type === "error" ? "danger" : event.type === "final" ? "success" : "running"}`} />
              <div>
                <strong>{event.type}</strong>
                <span>{eventTime(event)}</span>
                <pre>{formatJson(event)}</pre>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MemoryPage({ memories, refresh }: { memories: MemoryItem[]; refresh: () => Promise<void> }) {
  const [content, setContent] = useState("");
  async function add() {
    if (!content.trim()) return;
    await window.agent.addMemory({ type: "fact", content });
    setContent("");
    await refresh();
  }
  return (
    <div className="page one-page glass-panel">
      <header className="page-header">
        <div>
          <h1>Memory</h1>
          <p>Manage local memory used by Agent Desk.</p>
        </div>
      </header>
      <div className="inline-form">
        <input value={content} onChange={(event) => setContent(event.target.value)} placeholder="Add a memory..." />
        <button className="run-btn" onClick={add}>
          <Plus size={16} />
          Add
        </button>
      </div>
      <div className="card-grid">
        {memories.map((memory) => (
          <div className="memory-card" key={memory.id}>
            <span className="pill muted">{memory.type}</span>
            <p>{memory.content}</p>
            <button
              className="icon-btn"
              onClick={async () => {
                await window.agent.deleteMemory(memory.id);
                await refresh();
              }}
              aria-label="delete memory"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsPage({ skills, tools, refresh }: { skills: SkillSummary[]; tools: ToolSummary[]; refresh: () => Promise<void> }) {
  const [selected, setSelected] = useState(skills[0]?.name ?? "");
  const skill = skills.find((item) => item.name === selected) ?? skills[0];
  const [draft, setDraft] = useState(skill?.instructions ?? "");
  useEffect(() => setDraft(skill?.instructions ?? ""), [skill?.name]);

  async function save() {
    if (!skill) return;
    await window.agent.saveSkill({ ...skill, instructions: draft });
    await refresh();
  }

  return (
    <div className="page skill-grid">
      <section className="glass-panel list-pane">
        <h1>Skills</h1>
        {skills.map((item) => (
          <button key={item.name} className={item.name === skill?.name ? "run-row active" : "run-row"} onClick={() => setSelected(item.name)}>
            <div>
              <strong>{item.name}</strong>
              <span>{item.description}</span>
            </div>
          </button>
        ))}
      </section>
      <section className="glass-panel editor-pane">
        <header className="page-header">
          <div>
            <h1>{skill?.name}</h1>
            <p>SKILL.md Editor</p>
          </div>
          <button className="run-btn" onClick={save}>Save Skill</button>
        </header>
        <textarea className="code-editor" value={draft} onChange={(event) => setDraft(event.target.value)} />
      </section>
      <section className="glass-panel allowed-pane">
        <h2>Allowed Tools</h2>
        {tools.map((tool) => (
          <label key={tool.name} className="check-row">
            <input type="checkbox" checked={skill?.allowedTools?.includes(tool.name) ?? false} readOnly />
            <span>{tool.name}</span>
          </label>
        ))}
      </section>
    </div>
  );
}

function ToolsPage({ tools }: { tools: ToolSummary[] }) {
  return (
    <div className="page one-page glass-panel">
      <header className="page-header">
        <div>
          <h1>Tools</h1>
          <p>Built-in and MCP tools available to the runtime.</p>
        </div>
      </header>
      <div className="table">
        {tools.map((tool) => (
          <div className="table-row" key={tool.name}>
            <Wrench size={16} />
            <strong>{tool.name}</strong>
            <span>{tool.description}</span>
            <span className={`pill ${tool.risk === "high" ? "danger" : tool.risk === "medium" ? "warning" : "success"}`}>{tool.risk}</span>
            <span className="pill muted">{tool.source}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function McpPage({ servers, refresh }: { servers: McpServerConfig[]; refresh: () => Promise<void> }) {
  const [selected, setSelected] = useState(servers[0]?.id ?? "");
  const server = servers.find((item) => item.id === selected) ?? servers[0];
  return (
    <div className="page split-page">
      <section className="glass-panel list-pane">
        <header className="pane-header">
          <h1>MCP Servers</h1>
          <button className="icon-btn" aria-label="add server">
            <Plus size={16} />
          </button>
        </header>
        {servers.map((item) => (
          <button key={item.id} className={item.id === server?.id ? "run-row active" : "run-row"} onClick={() => setSelected(item.id)}>
            <div>
              <strong>{item.name}</strong>
              <span>{item.command}</span>
            </div>
            <span className={`pill ${statusClass(item.status)}`}>{item.status}</span>
          </button>
        ))}
      </section>
      <section className="glass-panel detail-pane">
        <header className="page-header">
          <div>
            <h1>{server?.name}</h1>
            <p>{server?.id}</p>
          </div>
          <button className="secondary-btn" onClick={refresh}>Test Connection</button>
        </header>
        <label className="field">
          <span>Command</span>
          <input value={server?.command ?? ""} readOnly />
        </label>
        <label className="field">
          <span>Arguments</span>
          <textarea value={server?.args.join(" ") ?? ""} readOnly />
        </label>
        <h2>Discovered Tools</h2>
        <div className="table">
          {server?.tools.map((tool) => (
            <div className="table-row" key={tool}>
              <TerminalSquare size={16} />
              <strong>{tool}</strong>
              <span>Available through MCP</span>
              <Check size={16} className="ok-icon" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SettingsPage({ config, setConfig }: { config: AppConfig; setConfig: (config: AppConfig) => void }) {
  const [draft, setDraft] = useState(config);
  async function save() {
    const next = await window.agent.updateConfig(draft);
    setConfig(next);
  }
  return (
    <div className="page settings-grid">
      <section className="glass-panel settings-nav">
        <h1>Settings</h1>
        <button className="run-row active">
          <KeyRound size={16} />
          <div>
            <strong>Models</strong>
            <span>DeepSeek provider</span>
          </div>
        </button>
      </section>
      <section className="glass-panel settings-panel">
        <header className="page-header">
          <div>
            <h1>DeepSeek</h1>
            <p>OpenAI-compatible model provider.</p>
          </div>
          <span className={`pill ${draft.model.apiKey ? "success" : "warning"}`}>{draft.model.apiKey ? "Configured" : "Missing Key"}</span>
        </header>
        <label className="field">
          <span>Provider</span>
          <select
            value={draft.model.provider}
            onChange={(event) => setDraft({ ...draft, model: { ...draft.model, provider: event.target.value as "scripted" | "deepseek" } })}
          >
            <option value="scripted">Scripted</option>
            <option value="deepseek">DeepSeek</option>
          </select>
        </label>
        <label className="field">
          <span>API Key</span>
          <input
            type="password"
            value={draft.model.apiKey}
            onChange={(event) => setDraft({ ...draft, model: { ...draft.model, apiKey: event.target.value } })}
          />
        </label>
        <label className="field">
          <span>Base URL</span>
          <input value={draft.model.baseURL} onChange={(event) => setDraft({ ...draft, model: { ...draft.model, baseURL: event.target.value } })} />
        </label>
        <label className="field">
          <span>Model</span>
          <input value={draft.model.model} onChange={(event) => setDraft({ ...draft, model: { ...draft.model, model: event.target.value } })} />
        </label>
        <div className="range-grid">
          <label className="field">
            <span>Max Steps</span>
            <input
              type="number"
              value={draft.runtime.maxSteps}
              onChange={(event) => setDraft({ ...draft, runtime: { ...draft.runtime, maxSteps: Number(event.target.value) } })}
            />
          </label>
          <label className="field">
            <span>Tool Timeout</span>
            <input
              type="number"
              value={draft.runtime.toolTimeoutMs}
              onChange={(event) => setDraft({ ...draft, runtime: { ...draft.runtime, toolTimeoutMs: Number(event.target.value) } })}
            />
          </label>
        </div>
        <label className="toggle-row">
          <span>High Risk Tools Require Approval</span>
          <input
            type="checkbox"
            checked={draft.security.requireApprovalForHighRisk}
            onChange={(event) =>
              setDraft({ ...draft, security: { ...draft.security, requireApprovalForHighRisk: event.target.checked } })
            }
          />
        </label>
        <button className="run-btn save-settings" onClick={save}>Save Changes</button>
      </section>
    </div>
  );
}
