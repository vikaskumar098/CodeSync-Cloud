import { useEffect, useMemo, useState } from "react"
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FolderKanban,
  GitBranch,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react"
import {
  formatRelativeTime,
  safeCopyText,
  sanitizeUsername,
  scorePasswordStrength,
  validateRoomId,
} from "../utils/helpers"

function CreateWorkspaceModal({ open, profile, onClose, onWorkspaceCreated }) {
  const [workspaceName, setWorkspaceName] = useState("")
  const [projectName, setProjectName] = useState("")
  const [ownerName, setOwnerName] = useState(profile?.displayName || "")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  if (!open) return null

  const strength = scorePasswordStrength(password)
  const needsOwnerName = !profile?.displayName

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    const cleanWorkspaceName = workspaceName.trim()
    const cleanProjectName = projectName.trim()
    const cleanOwnerName = sanitizeUsername(ownerName || profile?.displayName || "")

    if (!cleanWorkspaceName) {
      setError("Workspace Name is required.")
      return
    }
    if (!cleanProjectName) {
      setError("Project Name is required.")
      return
    }
    if (!cleanOwnerName) {
      setError("Your Display Name is required to create a workspace.")
      return
    }
    if (!strength.valid) {
      setError(strength.message)
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceName: cleanWorkspaceName,
          projectName: cleanProjectName,
          password,
          confirmPassword,
          ownerUserId: profile.userId,
          ownerUsername: cleanOwnerName,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.workspace || !data.accessToken) {
        setError(data.error || "Could not create private workspace.")
        return
      }

      setWorkspaceName("")
      setProjectName("")
      setPassword("")
      setConfirmPassword("")
      setShowPassword(false)
      setShowConfirm(false)
      onClose()
      onWorkspaceCreated({
        workspace: data.workspace,
        accessToken: data.accessToken,
        invitePath: data.invitePath,
        ownerDisplayName: cleanOwnerName,
      })
    } catch {
      setError("Unable to reach server. Make sure backend/server.js is running.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ background: "var(--overlay-backdrop)" }}
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md cs-card rounded-3xl p-7 space-y-5 max-h-[92vh] overflow-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-active)] text-[var(--accent-primary)] text-[10px] uppercase tracking-[0.14em] font-semibold">
              <Lock size={10} />
              <span>Private Workspace</span>
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Create Workspace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {needsOwnerName && (
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
                Your Display Name
              </label>
              <input
                type="text"
                maxLength={32}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., Vikas Kumar"
                className="w-full rounded-xl cs-input px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
              Workspace Name *
            </label>
            <input
              type="text"
              maxLength={64}
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="e.g., Backend Core Team"
              className="w-full rounded-xl cs-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
              Project Name *
            </label>
            <input
              type="text"
              maxLength={64}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., api-service"
              className="w-full rounded-xl cs-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
              Workspace Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars (letter + number)"
                className="w-full rounded-xl cs-input px-3.5 py-2.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {password && (
              <div className="space-y-1 pt-0.5">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      className="h-1 flex-1 rounded-full transition-colors"
                      style={{
                        background:
                          strength.score >= idx ? strength.color : "var(--border-color)",
                      }}
                    />
                  ))}
                </div>
                <p className="text-[11px]" style={{ color: strength.color }}>
                  Strength: {strength.label}
                  {strength.message ? ` — ${strength.message}` : ""}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
              Confirm Password *
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter workspace password"
                className="w-full rounded-xl cs-input px-3.5 py-2.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border status-error px-3 py-2 text-xs">{error}</div>
          )}

          <p className="text-[11px] text-[var(--text-muted)]">
            Every workspace is private by default. Passwords are hashed server-side with scrypt and never placed inside URLs.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-outline-cs px-5 py-2.5 rounded-full text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-champagne px-5 py-2.5 rounded-full text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Lock size={13} />
                  <span>Create Private Workspace</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DashboardView({
  mode = "dashboard",
  profile,
  workspaces,
  searchQuery,
  serverStatus,
  autoOpenCreate = false,
  onAutoOpenHandled,
  onOpenWorkspace,
  onWorkspaceCreated,
  onDeleteWorkspace,
  onNavigate,
}) {
  const [modalOpen, setModalOpen] = useState(Boolean(autoOpenCreate))
  const [joinRoomId, setJoinRoomId] = useState("")
  const [joinError, setJoinError] = useState("")
  const [copiedId, setCopiedId] = useState("")

  useEffect(() => {
    if (autoOpenCreate) {
      setModalOpen(true)
      onAutoOpenHandled?.()
    }
  }, [autoOpenCreate, onAutoOpenHandled])

  const displayName = profile?.displayName || "Developer"

  const filtered = useMemo(() => {
    const q = (searchQuery || "").trim().toLowerCase()
    if (!q) return workspaces
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q) ||
        (w.description || "").toLowerCase().includes(q)
    )
  }, [workspaces, searchQuery])

  const handleJoinRoom = (e) => {
    e.preventDefault()
    const check = validateRoomId(joinRoomId)
    if (!check.valid) {
      setJoinError(check.error)
      return
    }
    setJoinError("")
    setJoinRoomId("")
    onOpenWorkspace(check.value, check.value)
  }

  const handleCopyInvite = async (ws) => {
    const query = ws.inviteCode ? `?invite=${encodeURIComponent(ws.inviteCode)}` : ""
    const url = `${window.location.origin}/room/${ws.id}${query}`
    const ok = await safeCopyText(url)
    if (ok) {
      setCopiedId(ws.id)
      window.setTimeout(() => setCopiedId(""), 1800)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-champagne)] font-semibold mb-2">
            {mode === "workspaces" ? "Workspace Directory" : "Developer Studio"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            {mode === "workspaces" ? "Your Workspaces" : `Welcome back, ${displayName}`}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Launch real-time rooms, manage your saved workspaces, and check live server status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-champagne px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>New Workspace</span>
        </button>
      </div>

      {mode === "dashboard" && (
        <section className="relative overflow-hidden rounded-[2rem] cs-banner p-7 sm:p-10">
          <div className="relative z-10 max-w-xl space-y-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent-champagne)] font-semibold">
              Live Collaboration Engine
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-[var(--text-primary)]">
              Your Ideas. Your Platform.
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Every workspace is <strong className="text-[var(--text-primary)]">private and password-protected</strong>.
              Only authorized developers with the workspace password can access Yjs sync, cursors, voice chat, or code execution.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn-champagne px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-2"
              >
                <Lock size={14} />
                <span>Create Private Workspace</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Telemetry + Join Room */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="cs-card rounded-2xl p-5">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Saved Rooms
            </p>
            <p className="font-display text-3xl font-bold text-[var(--text-primary)] mt-2">
              {workspaces.length}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Stored locally</p>
          </div>

          <div className="cs-card rounded-2xl p-5">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Server Rooms
            </p>
            <p className="font-display text-3xl font-bold text-[var(--accent-primary)] mt-2">
              {typeof serverStatus?.activeRooms === "number" ? serverStatus.activeRooms : "—"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Live from /api/status</p>
          </div>

          <div className="cs-card rounded-2xl p-5 col-span-2 sm:col-span-1">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Execution
            </p>
            <p className="font-display text-base font-semibold text-[var(--text-primary)] mt-3">
              {serverStatus?.dockerAvailable ? "Docker Ready" : "Offline"}
            </p>
            <p className="text-[11px] text-[var(--accent-champagne)] mt-1">
              {serverStatus?.dockerAvailable ? "7 languages isolated" : "Start Docker Desktop"}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleJoinRoom}
          className="lg:col-span-5 cs-card rounded-2xl p-5 flex flex-col justify-between gap-3"
        >
          <p className="text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-semibold">
            Join Existing Room by ID
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinRoomId}
              onChange={(e) => setJoinRoomId(e.target.value)}
              placeholder="e.g., team-sprint-42"
              className="flex-1 rounded-xl cs-input px-3.5 py-2.5 text-xs sm:text-sm font-mono"
            />
            <button type="submit" className="btn-champagne px-4 py-2.5 rounded-xl text-xs shrink-0">
              Join
            </button>
          </div>
          {joinError && <p className="text-xs text-[var(--status-error)]">{joinError}</p>}
        </form>
      </div>

      {/* Workspace Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Recent Workspaces
          </h2>
          {mode === "dashboard" && (
            <button
              type="button"
              onClick={() => onNavigate("/workspaces")}
              className="text-xs text-[var(--accent-primary)] font-medium hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="cs-card rounded-2xl p-10 text-center space-y-3">
            <Lock size={28} className="mx-auto text-[var(--accent-primary)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              {workspaces.length === 0
                ? "No private workspaces yet. Create a password-protected workspace or join one by Room ID."
                : "No workspaces match your filter."}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((ws) => (
              <article
                key={ws.id}
                className="cs-card rounded-2xl p-5 flex flex-col justify-between gap-5 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-active)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                      <FolderKanban size={18} />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-active)] text-[var(--accent-primary)] text-[9px] uppercase tracking-[0.12em] font-semibold">
                        <Lock size={9} />
                        <span>Private</span>
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatRelativeTime(ws.lastOpenedAt)}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                    {ws.name}
                  </h3>
                  <p className="text-xs font-mono text-[var(--accent-primary)] truncate">
                    /{ws.id}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {ws.projectName ? `Project: ${ws.projectName}` : ws.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace(ws.id, ws.name)}
                    className="btn-champagne px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Open Room</span>
                    <ArrowRight size={13} />
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(ws)}
                      title="Copy invite URL (without password)"
                      className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {copiedId === ws.id ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkspace(ws.id)}
                      title="Remove from local list"
                      className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--status-error)] hover:bg-[var(--bg-hover)]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {mode === "dashboard" && (
        <section className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: Sparkles, title: "AI Assistant", desc: "Prompt builder & Phase 6 status", path: "/ai" },
            { icon: GitBranch, title: "GitHub Sync", desc: "Repo validator & Phase 7 plan", path: "/github" },
            { icon: Users, title: "Teams & Invites", desc: "Share rooms & active peers", path: "/teams" },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className="cs-card rounded-2xl p-5 text-left hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-active)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="font-display font-semibold text-sm text-[var(--text-primary)]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{item.desc}</p>
                  </div>
                </div>
                <ArrowRight size={15} className="text-[var(--text-muted)]" />
              </button>
            )
          })}
        </section>
      )}

      <CreateWorkspaceModal
        open={modalOpen}
        profile={profile}
        onClose={() => setModalOpen(false)}
        onWorkspaceCreated={onWorkspaceCreated}
      />
    </div>
  )
}

export default DashboardView
