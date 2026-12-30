import { useState } from "react"
import { ArrowRight, Check, Copy, Lock, Share2, ShieldCheck, X } from "lucide-react"
import { safeCopyText } from "../utils/helpers"

function WorkspaceInviteModal({
  open,
  workspace,
  invitePath,
  onClose,
  onEnterWorkspace,
  enterLabel = "Enter Workspace",
}) {
  const [copiedKey, setCopiedKey] = useState("")
  const [shareNote, setShareNote] = useState("")

  if (!open || !workspace) return null

  const roomId = workspace.roomId || workspace.id
  const inviteCode = workspace.inviteCode || ""
  const resolvedPath =
    invitePath || `/room/${roomId}${inviteCode ? `?invite=${encodeURIComponent(inviteCode)}` : ""}`
  const inviteUrl = `${window.location.origin}${resolvedPath}`

  const handleCopy = async (key, text) => {
    const ok = await safeCopyText(text)
    if (ok) {
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(""), 1800)
    }
  }

  const handleShare = async () => {
    const shareText = `Join my private CodeSync-Cloud workspace "${workspace.workspaceName || workspace.name || roomId}".\nRoom ID: ${roomId}\nLink: ${inviteUrl}\n(I will send the workspace password separately.)`
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `CodeSync Invite — ${workspace.workspaceName || roomId}`,
          text: shareText,
          url: inviteUrl,
        })
        setShareNote("Invitation shared.")
        window.setTimeout(() => setShareNote(""), 2200)
        return
      } catch (err) {
        if (err?.name === "AbortError") return
      }
    }
    const ok = await safeCopyText(shareText)
    if (ok) {
      setShareNote("Invitation message copied (without password).")
      window.setTimeout(() => setShareNote(""), 2400)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ background: "var(--overlay-backdrop)" }}
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg cs-card rounded-3xl p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border status-success text-[10px] font-semibold uppercase tracking-[0.14em]">
              <Lock size={11} />
              <span>Private Workspace Ready</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {workspace.workspaceName || workspace.name || roomId}
            </h2>
            {workspace.projectName && (
              <p className="text-xs text-[var(--text-secondary)]">
                Project: <span className="text-[var(--text-primary)] font-medium">{workspace.projectName}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invitation modal"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-2xl border status-warning p-3.5 text-xs flex items-start gap-2.5">
          <ShieldCheck size={16} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[var(--text-secondary)]">
            For security, the workspace <strong className="text-[var(--text-primary)]">password is never included</strong> in the URL or invitation message. Send the password separately to trusted collaborators.
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-semibold">
              Room ID
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={roomId}
                className="flex-1 rounded-xl cs-input px-3.5 py-2.5 text-xs sm:text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => handleCopy("roomId", roomId)}
                className="btn-outline-cs px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedKey === "roomId" ? <Check size={14} className="text-[var(--status-success)]" /> : <Copy size={14} />}
                <span>{copiedKey === "roomId" ? "Copied" : "Copy ID"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)] font-semibold">
              Workspace Invitation Link
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 rounded-xl cs-input px-3.5 py-2.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => handleCopy("link", inviteUrl)}
                className="btn-outline-cs px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedKey === "link" ? <Check size={14} className="text-[var(--status-success)]" /> : <Copy size={14} />}
                <span>{copiedKey === "link" ? "Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>
        </div>

        {shareNote && (
          <p className="text-xs text-[var(--status-success)] font-medium">{shareNote}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleShare}
            className="btn-outline-cs px-4 py-2.5 rounded-full text-xs inline-flex items-center gap-1.5"
          >
            <Share2 size={14} />
            <span>Share Invitation</span>
          </button>

          {onEnterWorkspace ? (
            <button
              type="button"
              onClick={() => onEnterWorkspace(workspace)}
              className="btn-champagne px-5 py-2.5 rounded-full text-xs inline-flex items-center gap-1.5"
            >
              <span>{enterLabel}</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="btn-champagne px-5 py-2.5 rounded-full text-xs"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default WorkspaceInviteModal
