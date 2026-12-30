import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react"
import BrandMark from "./BrandMark"
import { sanitizeUsername, validateRoomId } from "../utils/helpers"

function JoinWorkspaceView({
  initialRoomId = "",
  inviteCode = "",
  profile,
  notice = "",
  onNavigate,
  onJoined,
}) {
  const [roomId, setRoomId] = useState(initialRoomId)
  const [displayName, setDisplayName] = useState(profile?.displayName || "")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [workspaceMeta, setWorkspaceMeta] = useState(null)
  const [metaStatus, setMetaStatus] = useState("idle") // idle | loading | found | not_found | error
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    setRoomId(initialRoomId)
  }, [initialRoomId])

  useEffect(() => {
    const check = validateRoomId(roomId)
    if (!check.valid) {
      setWorkspaceMeta(null)
      setMetaStatus("idle")
      return
    }

    let active = true
    setMetaStatus("loading")
    fetch(`/api/workspaces/${encodeURIComponent(check.value)}/info`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!active) return
        if (res.ok && data.workspace) {
          setWorkspaceMeta(data.workspace)
          setMetaStatus("found")
        } else if (res.status === 404) {
          setWorkspaceMeta(null)
          setMetaStatus("not_found")
        } else {
          setWorkspaceMeta(null)
          setMetaStatus("error")
        }
      })
      .catch(() => {
        if (!active) return
        setWorkspaceMeta(null)
        setMetaStatus("error")
      })

    return () => {
      active = false
    }
  }, [roomId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    const roomCheck = validateRoomId(roomId)
    if (!roomCheck.valid) {
      setError(roomCheck.error)
      return
    }
    const cleanName = sanitizeUsername(displayName)
    if (!cleanName) {
      setError("Please enter your display name to join this workspace.")
      return
    }
    if (!password) {
      setError("Workspace password is required.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(roomCheck.value)}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          userId: profile.userId,
          username: cleanName,
          inviteCode: inviteCode || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.accessToken) {
        setError(data.error || "Unable to join workspace. Please verify your credentials.")
        return
      }
      setPassword("")
      onJoined({
        workspace: data.workspace,
        accessToken: data.accessToken,
        role: data.role || "collaborator",
        displayName: cleanName,
      })
    } catch {
      setError("Cannot reach the CodeSync server. Please check that the backend is running.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-app-atmosphere flex flex-col px-6 py-8">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <button type="button" onClick={() => onNavigate("/")} aria-label="Back to Home">
          <BrandMark size={30} />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/dashboard")}
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1.5"
        >
          <ArrowLeft size={15} />
          <span>Dashboard</span>
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg cs-card rounded-[2rem] p-8 sm:p-10 space-y-6"
        >
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-active)] text-[var(--accent-primary)] text-[11px] font-semibold uppercase tracking-[0.14em]">
              <Lock size={12} />
              <span>Private Workspace Access</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {workspaceMeta?.workspaceName || "Join Private Workspace"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {workspaceMeta?.projectName
                ? `Project "${workspaceMeta.projectName}" requires a workspace password verified on the server.`
                : "Enter the workspace ID and password provided by the workspace owner."}
            </p>
          </div>

          {notice && (
            <div className="rounded-2xl border status-warning p-3.5 flex items-start gap-2.5 text-xs">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed text-[var(--text-primary)]">{notice}</p>
            </div>
          )}

          {metaStatus === "not_found" && (
            <div className="rounded-2xl border status-error p-3.5 flex items-start gap-2.5 text-xs">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p>Workspace not found. Check the Workspace ID or ask the owner to create a private room.</p>
            </div>
          )}

          {workspaceMeta?.closed && (
            <div className="rounded-2xl border status-error p-3.5 flex items-start gap-2.5 text-xs">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p>This workspace has been closed by its owner and no longer accepts connections.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="join-workspace-id"
                className="block text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium"
              >
                Workspace ID
              </label>
              <input
                id="join-workspace-id"
                type="text"
                maxLength={64}
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="e.g., api-sprint-a1b2c3d4"
                className="w-full rounded-2xl cs-input px-4 py-3 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="join-display-name"
                className="block text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium"
              >
                Your Display Name
              </label>
              <input
                id="join-display-name"
                type="text"
                maxLength={32}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Rahul Sharma"
                className="w-full rounded-2xl cs-input px-4 py-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="join-workspace-password"
                className="block text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium"
              >
                Workspace Password
              </label>
              <div className="relative">
                <input
                  id="join-workspace-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter private room password"
                  className="w-full rounded-2xl cs-input px-4 py-3 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border status-error px-3.5 py-2.5 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || workspaceMeta?.closed}
              className="btn-champagne w-full py-3.5 rounded-full text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>Join Workspace</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="text-center text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span>Protected by scrypt + HMAC room tokens</span>
            <button
              type="button"
              onClick={() => onNavigate("/dashboard")}
              className="text-[var(--accent-primary)] font-medium hover:underline shrink-0"
            >
              Create New
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default JoinWorkspaceView
