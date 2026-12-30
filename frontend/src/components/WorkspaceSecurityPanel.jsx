import { useCallback, useEffect, useState } from "react"
import {
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Shield,
  UserMinus,
  XCircle,
} from "lucide-react"
import { pickAvatarColor, scorePasswordStrength } from "../utils/helpers"

function WorkspaceSecurityPanel({
  roomId,
  accessToken,
  role,
  localUserId,
  onTokenUpdated,
  onOpenInvite,
  onWorkspaceClosed,
}) {
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  // Password reset form state
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [busyAction, setBusyAction] = useState("")

  const isOwner = role === "owner" || workspace?.ownerUserId === localUserId
  const strength = scorePasswordStrength(newPassword)

  const loadMembers = useCallback(async () => {
    if (!roomId || !accessToken) return
    setLoading(true)
    setError("")
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(roomId)}/members`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to load workspace security details.")
        return
      }
      setWorkspace(data.workspace)
    } catch {
      setError("Unable to reach server for security details.")
    } finally {
      setLoading(false)
    }
  }, [roomId, accessToken])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setError("")
    setMessage("")
    if (!strength.valid) {
      setError(strength.message)
      return
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.")
      return
    }

    setBusyAction("password")
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(roomId)}/security/password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ newPassword, confirmPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to reset password.")
        return
      }
      setNewPassword("")
      setConfirmPassword("")
      setWorkspace(data.workspace)
      setMessage("Password reset. All other active sessions were disconnected and invite link rotated.")
      onTokenUpdated?.(data.accessToken, data.workspace, data.invitePath)
    } catch {
      setError("Network error while resetting workspace password.")
    } finally {
      setBusyAction("")
    }
  }

  const handleRegenerateInvite = async () => {
    setError("")
    setMessage("")
    setBusyAction("invite")
    try {
      const res = await fetch(
        `/api/workspaces/${encodeURIComponent(roomId)}/security/regenerate-invite`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to regenerate invitation link.")
        return
      }
      setWorkspace(data.workspace)
      setMessage("Invitation link regenerated. Previous invite links are now invalid.")
      onOpenInvite?.(data.workspace, data.invitePath)
    } catch {
      setError("Network error while regenerating invite link.")
    } finally {
      setBusyAction("")
    }
  }

  const handleRemoveMember = async (member) => {
    if (!window.confirm(`Remove ${member.username} and immediately revoke their workspace access?`)) {
      return
    }
    setError("")
    setMessage("")
    setBusyAction(`remove-${member.userId}`)
    try {
      const res = await fetch(
        `/api/workspaces/${encodeURIComponent(roomId)}/members/${encodeURIComponent(member.userId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to remove collaborator.")
        return
      }
      setWorkspace(data.workspace)
      setMessage(`${member.username} was removed and disconnected from editor & voice.`)
    } catch {
      setError("Network error while removing collaborator.")
    } finally {
      setBusyAction("")
    }
  }

  const handleCloseWorkspace = async () => {
    if (
      !window.confirm(
        "Close this private workspace permanently? All active collaborators will be disconnected immediately."
      )
    ) {
      return
    }
    setError("")
    setMessage("")
    setBusyAction("close")
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(roomId)}/security/close`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to close workspace.")
        return
      }
      onWorkspaceClosed?.("Workspace closed by owner.")
    } catch {
      setError("Network error while closing workspace.")
    } finally {
      setBusyAction("")
    }
  }

  const members = workspace?.members || []
  const owner = members.find((m) => m.role === "owner")
  const onlineMembers = members.filter((m) => m.online && m.role !== "owner")
  const offlineMembers = members.filter((m) => !m.online && m.role !== "owner")

  return (
    <div className="p-3.5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Lock size={13} className="text-[var(--accent-primary)]" />
          <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-semibold">
            Private Security
          </p>
        </div>
        <button
          type="button"
          onClick={loadMembers}
          title="Refresh member list"
          className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {error && <div className="rounded-xl border status-error p-2.5 text-[11px]">{error}</div>}
      {message && <div className="rounded-xl border status-success p-2.5 text-[11px]">{message}</div>}

      {/* Owner + Members */}
      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] font-semibold">
          Workspace Owner
        </p>
        {owner ? (
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-active)] p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                style={{ background: pickAvatarColor(owner.userId) }}
              >
                {(owner.username || "O").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {owner.username} {owner.userId === localUserId ? "(You)" : ""}
                </p>
                <p className="text-[10px] text-[var(--status-success)]">
                  {owner.online ? "● Online" : "○ Offline"}
                </p>
              </div>
            </div>
            <Crown size={13} className="text-[var(--accent-champagne)] shrink-0" />
          </div>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)]">Loading...</p>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] font-semibold">
          Active Collaborators ({onlineMembers.length})
        </p>
        {onlineMembers.length === 0 ? (
          <p className="text-[11px] text-[var(--text-muted)]">No other collaborators online.</p>
        ) : (
          onlineMembers.map((m) => (
            <div
              key={m.userId}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-2 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                  style={{ background: pickAvatarColor(m.userId) }}
                >
                  {(m.username || "C").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{m.username}</p>
                  <p className="text-[10px] text-[var(--status-success)]">● Online</p>
                </div>
              </div>
              {isOwner && (
                <button
                  type="button"
                  disabled={busyAction === `remove-${m.userId}`}
                  onClick={() => handleRemoveMember(m)}
                  title="Remove and revoke access"
                  className="p-1.5 rounded-lg text-[var(--status-error)] hover:bg-[var(--bg-hover)] disabled:opacity-50"
                >
                  <UserMinus size={13} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {offlineMembers.length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] font-semibold">
            Offline Members ({offlineMembers.length})
          </p>
          {offlineMembers.map((m) => (
            <div
              key={m.userId}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-2 flex items-center justify-between gap-2 opacity-80"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                  style={{ background: pickAvatarColor(m.userId) }}
                >
                  {(m.username || "C").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{m.username}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">○ Offline</p>
                </div>
              </div>
              {isOwner && (
                <button
                  type="button"
                  disabled={busyAction === `remove-${m.userId}`}
                  onClick={() => handleRemoveMember(m)}
                  title="Revoke access"
                  className="p-1.5 rounded-lg text-[var(--status-error)] hover:bg-[var(--bg-hover)] disabled:opacity-50"
                >
                  <UserMinus size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Owner-only Controls */}
      {isOwner ? (
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--accent-champagne)] font-semibold">
            <Shield size={12} />
            <span>Owner Controls</span>
          </div>

          <button
            type="button"
            disabled={busyAction === "invite"}
            onClick={() => workspace && onOpenInvite?.(workspace, `/room/${roomId}?invite=${workspace.inviteCode}`)}
            className="w-full btn-outline-cs py-2 rounded-xl text-[11px] font-medium"
          >
            Open Invitation Modal
          </button>

          <button
            type="button"
            disabled={busyAction === "invite"}
            onClick={handleRegenerateInvite}
            className="w-full btn-outline-cs py-2 rounded-xl text-[11px] font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={12} className={busyAction === "invite" ? "animate-spin" : ""} />
            <span>Regenerate Invite Link</span>
          </button>

          <form onSubmit={handleResetPassword} className="space-y-2 rounded-xl cs-panel p-3">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--accent-primary)] font-semibold flex items-center gap-1">
              <KeyRound size={11} />
              <span>Reset Workspace Password</span>
            </p>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (8+ chars)"
                className="w-full rounded-lg cs-input px-2.5 py-2 pr-8 text-[11px]"
              />
              <button
                type="button"
                onClick={() => setShowPw((prev) => !prev)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
            {newPassword && (
              <div className="space-y-1">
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
                <p className="text-[10px]" style={{ color: strength.color }}>
                  {strength.label}
                  {strength.message ? ` · ${strength.message}` : ""}
                </p>
              </div>
            )}
            <input
              type={showPw ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg cs-input px-2.5 py-2 text-[11px]"
            />
            <button
              type="submit"
              disabled={busyAction === "password"}
              className="w-full btn-champagne py-2 rounded-lg text-[11px] disabled:opacity-60"
            >
              {busyAction === "password" ? "Updating..." : "Reset Password"}
            </button>
          </form>

          <button
            type="button"
            disabled={busyAction === "close"}
            onClick={handleCloseWorkspace}
            className="w-full bg-[#C45151] hover:bg-[#a94242] text-white py-2 rounded-xl text-[11px] font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <XCircle size={13} />
            <span>{busyAction === "close" ? "Closing..." : "Close Workspace"}</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-2.5 text-[11px] text-[var(--text-secondary)]">
          Only the workspace owner can change the password, rotate invites, remove collaborators, or close this room.
        </div>
      )}
    </div>
  )
}

export default WorkspaceSecurityPanel
