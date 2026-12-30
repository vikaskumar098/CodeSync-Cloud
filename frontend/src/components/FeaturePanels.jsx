import { useState } from "react"
import { Check, Copy, GitBranch, Info, Sparkles, User, Users } from "lucide-react"
import {
  AVATAR_PALETTE,
  isValidGitHubRepoUrl,
  pickAvatarColor,
  safeCopyText,
} from "../utils/helpers"

const AI_ACTIONS = [
  { id: "explain", label: "Explain Code", instruction: "Explain what this code does step by step, including edge cases:" },
  { id: "debug", label: "Fix / Debug", instruction: "Identify any bugs, security flaws, or runtime risks and propose a clean fix:" },
  { id: "refactor", label: "Refactor", instruction: "Refactor this code for clarity, modularity, and maintainability:" },
  { id: "tests", label: "Unit Tests", instruction: "Write concise unit tests covering happy paths and edge cases for:" },
]

export function AiAssistantPanel({
  activeFile = "",
  activeCode = "",
  serverStatus,
  compact = false,
}) {
  const [selectedAction, setSelectedAction] = useState(AI_ACTIONS[0].id)
  const [customQuestion, setCustomQuestion] = useState("")
  const [copied, setCopied] = useState(false)

  const action = AI_ACTIONS.find((a) => a.id === selectedAction) || AI_ACTIONS[0]
  const lineCount = activeCode ? activeCode.split("\n").length : 0

  const generatedPrompt = [
    action.instruction,
    customQuestion.trim() ? `Focus: ${customQuestion.trim()}` : "",
    activeFile ? `\nFile: ${activeFile} (${lineCount} lines)` : "",
    activeCode ? `\n\`\`\`\n${activeCode}\n\`\`\`` : "",
  ]
    .filter(Boolean)
    .join("\n")

  const handleCopy = async () => {
    const ok = await safeCopyText(generatedPrompt)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className={compact ? "h-full flex flex-col p-4 gap-4 overflow-auto" : "space-y-6 max-w-3xl"}>
      <div className={compact ? "space-y-1" : "space-y-2"}>
        <div className="flex items-center gap-2 text-[var(--accent-champagne)]">
          <Sparkles size={compact ? 16 : 18} />
          <h2
            className={`font-display font-bold text-[var(--text-primary)] ${
              compact ? "text-base" : "text-3xl"
            }`}
          >
            AI Assistant
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Backend inference status:{" "}
          <span className="text-[var(--accent-primary)] font-mono">
            {serverStatus?.aiMode || "disabled-pending-phase6"}
          </span>
        </p>
      </div>

      <div className="rounded-2xl border status-warning p-3.5 text-xs flex items-start gap-2.5">
        <Info size={15} className="shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[var(--text-secondary)]">
          No fake AI responses are generated here. Live backend-proxied AI (zero frontend
          API keys) is planned for Phase 6. Build and copy a structured prompt using your
          active file context.
        </p>
      </div>

      {activeFile && (
        <div className="rounded-xl cs-panel px-3.5 py-2 text-xs flex items-center justify-between">
          <span className="font-mono text-[var(--accent-primary)] truncate">{activeFile}</span>
          <span className="text-[var(--text-muted)] shrink-0">{lineCount} lines</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {AI_ACTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedAction(item.id)}
            className={`px-3 py-2 rounded-xl text-xs border transition-colors ${
              selectedAction === item.id
                ? "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)] font-medium"
                : "bg-[var(--bg-panel)] border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        value={customQuestion}
        onChange={(e) => setCustomQuestion(e.target.value)}
        placeholder="Optional: add a specific question about your code..."
        className="w-full rounded-xl cs-input p-3 text-xs resize-none"
      />

      <button
        type="button"
        onClick={handleCopy}
        className="btn-champagne w-full py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-2"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        <span>{copied ? "Prompt Copied!" : "Copy Structured Prompt"}</span>
      </button>
    </div>
  )
}

export function GitHubPanel({ serverStatus }) {
  const [repoUrl, setRepoUrl] = useState("")
  const [checked, setChecked] = useState(null)

  const handleValidate = (e) => {
    e.preventDefault()
    setChecked(isValidGitHubRepoUrl(repoUrl))
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 text-[var(--accent-champagne)]">
          <GitBranch size={20} />
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            GitHub Integration
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Live status:{" "}
          <span className="font-mono text-[var(--accent-primary)]">
            {serverStatus?.githubMode || "disabled-pending-phase7"}
          </span>
        </p>
      </div>

      <div className="cs-card rounded-3xl p-7 space-y-5">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          OAuth connection, repository cloning, branch switching, diffs, commits, pushes,
          and pull requests require secure server-side token storage (Phase 7). You can
          validate a repository URL format below.
        </p>

        <form onSubmit={handleValidate} className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => {
              setRepoUrl(e.target.value)
              setChecked(null)
            }}
            placeholder="https://github.com/owner/repository.git"
            className="flex-1 rounded-xl cs-input px-4 py-3 text-sm font-mono"
          />
          <button type="submit" className="btn-champagne px-6 py-3 rounded-xl text-sm shrink-0">
            Validate URL
          </button>
        </form>

        {checked === true && (
          <p className="text-xs text-[var(--status-success)] font-medium">
            Valid GitHub repository URL format. Ready for Phase 7 OAuth import.
          </p>
        )}
        {checked === false && (
          <p className="text-xs text-[var(--status-error)] font-medium">
            Expected format: https://github.com/owner/repo (optional .git suffix).
          </p>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { title: "Minimal OAuth", desc: "Scoped repo permissions with encrypted server tokens" },
          { title: "Diff & Branches", desc: "Monaco DiffEditor preview before committing changes" },
          { title: "Safe Git Worker", desc: "Isolated clone & push operations outside main server" },
        ].map((item) => (
          <div key={item.title} className="cs-card rounded-2xl p-5 space-y-2">
            <h3 className="font-display font-semibold text-sm text-[var(--text-primary)]">
              {item.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TeamsPanel({ activeRoomId, onlineUsers = [] }) {
  const [copied, setCopied] = useState(false)
  const inviteUrl = `${window.location.origin}/room/${activeRoomId || "monaco-demo"}`

  const handleCopy = async () => {
    const ok = await safeCopyText(inviteUrl)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 text-[var(--accent-champagne)]">
          <Users size={20} />
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Team Management
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Share a private workspace invitation link (passwords are never included in URLs).
          Collaborators must verify the workspace password on the server to join.
        </p>
      </div>

      <div className="cs-card rounded-3xl p-7 space-y-4">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--accent-primary)] font-semibold">
          Share Active Room Link
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            className="flex-1 rounded-xl cs-input px-4 py-3 text-sm font-mono"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="btn-champagne px-5 py-3 rounded-xl text-sm inline-flex items-center justify-center gap-2 shrink-0"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? "Copied!" : "Copy Invite Link"}</span>
          </button>
        </div>
      </div>

      <div className="cs-card rounded-3xl p-7 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Currently Active Collaborators ({onlineUsers.length})
        </h2>
        {onlineUsers.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Open a room to see live connected peers here via Yjs Awareness.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {onlineUsers.map((u, idx) => (
              <div
                key={u.clientId ?? idx}
                className="rounded-xl cs-panel p-3.5 flex items-center gap-3"
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white"
                  style={{ background: u.color || pickAvatarColor(u.username) }}
                >
                  {(u.username || "G").charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{u.username}</p>
                  <p className="text-xs text-[var(--status-success)]">Connected · Guest Session</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function ProfilePanel({ profile, onSaveProfile }) {
  const [draft, setDraft] = useState(profile)
  const [saved, setSaved] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSaveProfile(draft)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 text-[var(--accent-champagne)]">
          <User size={20} />
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            User Profile
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Saved locally in this browser and broadcast to live collaboration rooms via Yjs Awareness.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="cs-card rounded-3xl p-7 space-y-6">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-display font-bold text-white border border-[var(--border-strong)]"
            style={{ background: draft.avatarColor }}
          >
            {(draft.displayName || "D").charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {draft.displayName || "Guest Developer"}
            </p>
            <p className="text-xs text-[var(--accent-primary)]">{draft.role || "Developer"}</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
            Display Name
          </label>
          <input
            type="text"
            maxLength={32}
            value={draft.displayName}
            onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
            placeholder="Your name"
            className="w-full rounded-xl cs-input px-4 py-3 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
            Role / Title
          </label>
          <input
            type="text"
            maxLength={48}
            value={draft.role}
            onChange={(e) => setDraft({ ...draft, role: e.target.value })}
            placeholder="Full Stack Developer"
            className="w-full rounded-xl cs-input px-4 py-3 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
            Bio
          </label>
          <textarea
            rows={2}
            maxLength={180}
            value={draft.bio}
            onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
            placeholder="Short developer bio"
            className="w-full rounded-xl cs-input p-3 text-sm resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium">
            Avatar Accent
          </label>
          <div className="flex flex-wrap gap-2.5">
            {AVATAR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setDraft({ ...draft, avatarColor: hex })}
                aria-label={`Select color ${hex}`}
                className={`w-9 h-9 rounded-xl border-2 transition-transform ${
                  draft.avatarColor === hex
                    ? "border-[var(--accent-champagne)] scale-110"
                    : "border-transparent"
                }`}
                style={{ background: hex }}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn-champagne px-6 py-3 rounded-full text-sm inline-flex items-center gap-2"
        >
          {saved && <Check size={15} />}
          <span>{saved ? "Profile Saved" : "Save Profile"}</span>
        </button>
      </form>
    </div>
  )
}
