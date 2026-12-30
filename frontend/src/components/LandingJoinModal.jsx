import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react"
import { sanitizeUsername, validateRoomId } from "../utils/helpers"

function LandingJoinModal({ open, profile, onClose, onJoined, onCreateNew }) {
  const [roomId, setRoomId] = useState("")
  const [displayName, setDisplayName] = useState(profile?.displayName || "")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [workspaceMeta, setWorkspaceMeta] = useState(null)
  const [metaState, setMetaState] = useState("idle") // idle | loading | found | not_found
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!open) return
    setDisplayName((prev) => prev || profile?.displayName || "")
    setError("")
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose, profile?.displayName])

  // Subtle live lookup for workspace name/closed status when Room ID is valid
  useEffect(() => {
    if (!open) return
    const check = validateRoomId(roomId)
    if (!check.valid) {
      setWorkspaceMeta(null)
      setMetaState("idle")
      return
    }

    let active = true
    const timer = window.setTimeout(() => {
      setMetaState("loading")
      fetch(`/api/workspaces/${encodeURIComponent(check.value)}/info`)
        .then(async (res) => {
          const data = await res.json().catch(() => ({}))
          if (!active) return
          if (res.ok && data.workspace) {
            setWorkspaceMeta(data.workspace)
            setMetaState("found")
          } else if (res.status === 404) {
            setWorkspaceMeta(null)
            setMetaState("not_found")
          } else {
            setWorkspaceMeta(null)
            setMetaState("idle")
          }
        })
        .catch(() => {
          if (!active) return
          setWorkspaceMeta(null)
          setMetaState("idle")
        })
    }, 280)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [open, roomId])

  const handleClose = () => {
    setPassword("")
    setShowPassword(false)
    setError("")
    onClose()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    const roomCheck = validateRoomId(roomId)
    if (!roomCheck.valid) {
      setError(roomCheck.error)
      return
    }

    const cleanName = sanitizeUsername(displayName || profile?.displayName || "")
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
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.accessToken) {
        setError(data.error || "Invalid room ID or workspace password.")
        return
      }

      setPassword("")
      setShowPassword(false)
      setRoomId("")
      onClose()
      onJoined({
        workspace: data.workspace,
        accessToken: data.accessToken,
        role: data.role || "collaborator",
        displayName: cleanName,
      })
    } catch {
      setError("Unable to reach the CodeSync server. Make sure the backend is running.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-join-title"
        >
          {/* Soft frosted backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#17172B]/28 backdrop-blur-md"
          />

          {/* Glass modal surface */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-[30px] p-7 sm:p-8 space-y-6"
            style={{
              background:
                "linear-gradient(155deg, rgba(255,255,255,0.88) 0%, rgba(240,242,255,0.84) 100%)",
              backdropFilter: "blur(28px)",
              WebkitBackdropFilter: "blur(28px)",
              border: "1px solid rgba(255,255,255,0.92)",
              boxShadow:
                "0 34px 80px -20px rgba(64,34,165,0.28), 0 12px 28px -12px rgba(23,23,43,0.12), inset 0 1px 0 rgba(255,255,255,0.98)",
            }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCD9FA]/80 border border-white/80 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4022A5]">
                  <Lock size={11} className="text-[#6041D8]" />
                  <span>Private Access</span>
                </div>
                <h2
                  id="landing-join-title"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17172B]"
                >
                  Join Workspace
                </h2>
                <p className="text-xs sm:text-sm text-[#777991] leading-relaxed">
                  Enter the Room ID and password shared by the workspace owner.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Join Workspace modal"
                className="w-9 h-9 rounded-full lg-btn-neu inline-flex items-center justify-center text-[#777991] hover:text-[#17172B] shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Live metadata indicator */}
            {metaState === "found" && workspaceMeta && !workspaceMeta.closed && (
              <div className="rounded-2xl bg-[#ECFDF5]/85 border border-[#A7F3D0] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#065F46]">
                <CheckCircle2 size={15} className="shrink-0" />
                <span className="truncate">
                  Found <strong>{workspaceMeta.workspaceName}</strong>
                  {workspaceMeta.projectName ? ` · ${workspaceMeta.projectName}` : ""}
                </span>
              </div>
            )}

            {metaState === "found" && workspaceMeta?.closed && (
              <div className="rounded-2xl bg-[#FEF2F2]/90 border border-[#FECACA] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#991B1B]">
                <AlertCircle size={15} className="shrink-0" />
                <span>This workspace has been closed by its owner.</span>
              </div>
            )}

            {metaState === "not_found" && (
              <div className="rounded-2xl bg-[#FEF2F2]/90 border border-[#FECACA] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#991B1B]">
                <AlertCircle size={15} className="shrink-0" />
                <span>No private workspace matches that Room ID.</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {!profile?.displayName && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="ld-join-display-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4022A5]"
                  >
                    Your Display Name
                  </label>
                  <input
                    id="ld-join-display-name"
                    type="text"
                    maxLength={32}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full rounded-2xl lg-input px-4 py-3 text-sm"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="ld-join-room-id"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4022A5]"
                >
                  Room ID
                </label>
                <input
                  id="ld-join-room-id"
                  type="text"
                  maxLength={64}
                  autoFocus
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  placeholder="e.g., api-service-a1b2c3d4"
                  className="w-full rounded-2xl lg-input px-4 py-3 text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ld-join-password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4022A5]"
                >
                  Workspace Password
                </label>
                <div className="relative">
                  <input
                    id="ld-join-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter room password"
                    className="w-full rounded-2xl lg-input px-4 py-3 pr-11 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#777991] hover:text-[#6041D8] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF2F2]/92 border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#991B1B]"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || workspaceMeta?.closed}
                className="lg-btn-primary w-full py-3.5 rounded-full text-sm sm:text-base inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Join Workspace</span>
                    <ArrowUpRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="pt-3 border-t border-[#DCD9FA]/80 flex items-center justify-between gap-2 text-xs text-[#777991]">
              <span>Verified on server · scrypt auth</span>
              <button
                type="button"
                onClick={() => {
                  handleClose()
                  onCreateNew?.()
                }}
                className="text-[#6041D8] font-semibold hover:text-[#4022A5] hover:underline shrink-0"
              >
                Create new instead
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default LandingJoinModal
