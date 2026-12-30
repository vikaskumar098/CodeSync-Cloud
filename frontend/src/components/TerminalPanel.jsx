import { AlertTriangle, Bug, CheckCircle2, Clock, Loader2, Terminal, Trash2 } from "lucide-react"
import { parseDiagnostics } from "../utils/helpers"

const STATUS_BADGE = {
  completed: { label: "Completed", cls: "status-success" },
  compile_error: { label: "Compilation Error", cls: "status-error" },
  runtime_error: { label: "Runtime Error", cls: "status-error" },
  timeout: { label: "Timeout", cls: "status-warning" },
  memory_limit: { label: "Memory Limit", cls: "status-error" },
  rate_limited: { label: "Rate Limited", cls: "status-warning" },
  unavailable: { label: "Sandbox Offline", cls: "status-warning" },
  unauthorized: { label: "Unauthorized", cls: "status-error" },
  invalid_input: { label: "Invalid Input", cls: "status-warning" },
  busy: { label: "Worker Busy", cls: "status-warning" },
}

function TerminalPanel({
  activeTab,
  setActiveTab,
  stdin,
  setStdin,
  isRunning,
  executionResult,
  executionHistory = [],
  onClear,
  onJumpToLine,
}) {
  const diagnostics = parseDiagnostics(executionResult?.stderr || "")
  const badge = executionResult
    ? STATUS_BADGE[executionResult.status] || STATUS_BADGE.runtime_error
    : null

  const tabs = [
    { id: "terminal", label: "Terminal" },
    { id: "output", label: "Output" },
    { id: "problems", label: "Problems", count: diagnostics.length },
    { id: "debug", label: "Debug Console" },
  ]

  return (
    <div className="h-[220px] border-t border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col shrink-0">
      {/* Tab Header */}
      <div className="h-9 px-3 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto h-full">
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 h-full text-[11px] uppercase tracking-[0.11em] font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                  active
                    ? "border-[var(--accent-champagne)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className="px-1.5 rounded-full status-error border text-[10px]">
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRunning && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--status-warning)]">
              <Loader2 size={12} className="animate-spin" />
              <span>Executing...</span>
            </span>
          )}
          {badge && !isRunning && (
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${badge.cls}`}>
              {badge.label}
            </span>
          )}
          {executionResult?.durationMs > 0 && !isRunning && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)] font-mono">
              <Clock size={11} />
              {executionResult.durationMs}ms
            </span>
          )}
          <button
            type="button"
            onClick={onClear}
            title="Clear output"
            aria-label="Clear output"
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-auto p-3.5 font-mono text-xs min-h-0 bg-[var(--bg-editor)] text-[var(--text-primary)]">
        {activeTab === "terminal" && (
          <div className="grid md:grid-cols-12 gap-3 h-full">
            <div className="md:col-span-5 flex flex-col gap-1.5">
              <label
                htmlFor="cs-stdin"
                className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-sans font-semibold"
              >
                Standard Input (stdin)
              </label>
              <textarea
                id="cs-stdin"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Optional input passed to your program..."
                className="flex-1 min-h-[90px] rounded-lg cs-input p-2.5 text-xs resize-none"
              />
            </div>

            <div className="md:col-span-7 flex flex-col gap-1.5 min-w-0">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-sans font-semibold flex items-center gap-1.5">
                <Terminal size={12} />
                <span>Recent Executions ({executionHistory.length})</span>
              </p>
              <div className="flex-1 overflow-auto space-y-1.5">
                {executionHistory.length === 0 ? (
                  <p className="text-[var(--text-muted)] text-xs font-sans">
                    No runs yet in this session. Select a language and click Run.
                  </p>
                ) : (
                  executionHistory.map((item) => {
                    const meta = STATUS_BADGE[item.status] || STATUS_BADGE.runtime_error
                    return (
                      <div
                        key={item.executionId}
                        className="rounded-lg bg-[var(--bg-panel)] border border-[var(--border-color)] px-3 py-1.5 flex items-center justify-between gap-3 text-[11px]"
                      >
                        <div className="truncate">
                          <span className="text-[var(--text-primary)] font-medium">{item.language}</span>
                          <span className="text-[var(--text-muted)] mx-1.5">·</span>
                          <span className="text-[var(--accent-primary)]">{item.executedBy}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] ${meta.cls}`}>
                            {meta.label}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {item.exitCode !== null ? `exit ${item.exitCode}` : ""}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "output" && (
          <div className="space-y-2.5">
            {isRunning && (
              <p className="text-[var(--status-warning)] flex items-center gap-2 font-sans text-xs">
                <Loader2 size={14} className="animate-spin" />
                Running inside isolated sandbox container...
              </p>
            )}

            {!isRunning && !executionResult && (
              <p className="text-[var(--text-muted)] font-sans text-xs">
                Ready. Click Run to execute code in an isolated container (no browser eval()).
              </p>
            )}

            {!isRunning && executionResult && (
              <>
                {executionResult.error && (
                  <div className="rounded-xl border status-warning p-3 font-sans text-xs flex items-start gap-2">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                    <span className="whitespace-pre-wrap">{executionResult.error}</span>
                  </div>
                )}

                {executionResult.stdout && (
                  <pre className="text-[var(--text-primary)] whitespace-pre-wrap break-words leading-relaxed">
                    {executionResult.stdout}
                  </pre>
                )}

                {executionResult.stderr && (
                  <pre className="text-[var(--status-error)] whitespace-pre-wrap break-words leading-relaxed">
                    {executionResult.stderr}
                  </pre>
                )}

                {executionResult.status === "completed" && (
                  <p className="text-[var(--status-success)] text-xs font-sans flex items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                    <CheckCircle2 size={13} />
                    <span>
                      Execution completed successfully (exit {executionResult.exitCode ?? 0},{" "}
                      {executionResult.durationMs}ms, run by {executionResult.executedBy}).
                    </span>
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === "problems" && (
          <div className="space-y-1.5">
            {diagnostics.length === 0 ? (
              <p className="text-[var(--text-muted)] font-sans text-xs">
                No compiler or runtime problems detected.
              </p>
            ) : (
              diagnostics.map((d, idx) => (
                <button
                  key={`${d.file}-${d.line}-${idx}`}
                  type="button"
                  onClick={() => d.line && onJumpToLine?.(d.line, d.column || 1)}
                  className="w-full text-left rounded-lg bg-[var(--bg-panel)] border border-[var(--border-color)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] px-3 py-2 flex items-start gap-2.5 transition-colors"
                >
                  <AlertTriangle
                    size={13}
                    className={
                      d.severity === "warning"
                        ? "text-[var(--status-warning)] mt-0.5 shrink-0"
                        : "text-[var(--status-error)] mt-0.5 shrink-0"
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[var(--text-primary)] text-xs break-words">{d.message}</p>
                    {d.line && (
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                        {d.file || "source"} · Line {d.line}
                        {d.column ? `, Col ${d.column}` : ""}
                      </p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === "debug" && (
          <div className="space-y-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-[var(--accent-primary)] font-sans text-xs font-semibold">
              <Bug size={13} />
              <span>Execution Telemetry</span>
            </div>
            {!executionResult ? (
              <p className="text-[var(--text-muted)] font-sans text-xs">
                Run code to inspect structured execution metadata.
              </p>
            ) : (
              <pre className="rounded-lg bg-[var(--bg-panel)] border border-[var(--border-color)] p-3 text-[var(--text-primary)] overflow-auto">
                {JSON.stringify(
                  {
                    executionId: executionResult.executionId,
                    language: executionResult.language,
                    status: executionResult.status,
                    compiled: executionResult.compiled,
                    exitCode: executionResult.exitCode,
                    durationMs: executionResult.durationMs,
                    executedBy: executionResult.executedBy,
                    roomId: executionResult.roomId,
                    timestamp: new Date(executionResult.timestamp || Date.now()).toISOString(),
                  },
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default TerminalPanel
