import { useState } from "react"
import {
  ArrowLeft,
  Check,
  Loader2,
  Lock,
  Mic,
  Moon,
  Play,
  Save,
  Share2,
  Sun,
  User,
} from "lucide-react"
import BrandMark from "./BrandMark"
import { EXECUTION_LANGUAGES, pickAvatarColor, safeCopyText } from "../utils/helpers"

const STATUS_META = {
  connected: { label: "Live", dot: "bg-[var(--status-success)]" },
  connecting: { label: "Syncing", dot: "bg-[var(--status-warning)] animate-pulse" },
  disconnected: { label: "Offline", dot: "bg-[var(--status-error)]" },
}

function Navbar({
  users,
  roomId,
  activeFile,
  connectionStatus = "disconnected",
  selectedLanguage,
  onSelectLanguage,
  languageInfo,
  isRunning = false,
  onSave,
  onRunCode,
  onNavigate,
  savedPulse,
  theme,
  onToggleTheme,
  voiceCount = 0,
  voiceActive = false,
  onToggleVoicePanel,
  onOpenInvite,
  profile,
}) {
  const [copied, setCopied] = useState(false)
  const status = STATUS_META[connectionStatus] || STATUS_META.disconnected
  const langOptions = languageInfo?.languages?.length ? languageInfo.languages : EXECUTION_LANGUAGES

  const handleShareClick = async () => {
    if (onOpenInvite) {
      onOpenInvite()
      return
    }
    const shareUrl = `${window.location.origin}/room/${roomId}`
    const ok = await safeCopyText(shareUrl)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <header className="h-14 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] backdrop-blur-md flex items-center justify-between px-3 sm:px-4 shrink-0 gap-2">
      {/* LEFT */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate("/dashboard")}
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] shrink-0"
        >
          <ArrowLeft size={16} />
        </button>

        <button type="button" onClick={() => onNavigate("/")} className="hidden sm:inline-flex shrink-0" aria-label="CodeSync Home">
          <BrandMark size={24} />
        </button>

        <div className="hidden md:flex items-center gap-1.5 text-xs text-[var(--text-secondary)] min-w-0">
          <Lock size={11} className="text-[var(--accent-primary)] shrink-0" title="Private password-protected workspace" />
          <span className="font-mono text-[var(--text-primary)] truncate max-w-[120px]">{roomId}</span>
          <span className="opacity-40">/</span>
          <span className="font-mono truncate max-w-[120px]">{activeFile}</span>
        </div>

        <div
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-panel)] text-[10px] font-medium text-[var(--text-secondary)] shrink-0"
          title={`WebSocket status: ${status.label}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          <span>{status.label}</span>
          <span className="hidden sm:inline text-[var(--text-muted)]">· {users.length}</span>
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <select
          aria-label="Execution language"
          value={selectedLanguage}
          onChange={(e) => onSelectLanguage(e.target.value)}
          className="hidden sm:block rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs px-2 py-1.5 outline-none focus:border-[var(--accent-champagne)]"
        >
          {langOptions.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.label}
              {typeof lang.available === "boolean" && !lang.available ? " (offline)" : ""}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onSave}
          title="Save / Sync check (Ctrl+S)"
          className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-panel)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <Save size={13} />
          <span>{savedPulse ? "Synced" : "Save"}</span>
        </button>

        <button
          type="button"
          disabled={isRunning}
          onClick={onRunCode}
          className="btn-champagne px-3 sm:px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-wait"
        >
          {isRunning ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
          <span>{isRunning ? "Running" : "Run"}</span>
        </button>

        <button
          type="button"
          onClick={handleShareClick}
          title="Share private workspace invitation (password never in URL)"
          className="px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-panel)] text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1"
        >
          {copied ? <Check size={13} className="text-[var(--status-success)]" /> : <Share2 size={13} />}
          <span className="hidden xl:inline">{copied ? "Copied" : "Share"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleVoicePanel}
          title="Open room voice chat (audio only)"
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
            voiceActive
              ? "status-success"
              : "bg-[var(--bg-panel)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          <Mic size={13} />
          <span className="hidden sm:inline">Voice</span>
          {voiceCount > 0 && <span className="font-mono text-[10px]">({voiceCount})</span>}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "light" ? "Switch to Graphite Dark" : "Switch to Ivory Light"}
          aria-label={theme === "light" ? "Switch to Graphite Dark" : "Switch to Ivory Light"}
          className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
        >
          {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/profile")}
          title={profile?.displayName || "Profile"}
          aria-label="Open profile"
          className="w-7 h-7 rounded-full border border-[var(--border-strong)] flex items-center justify-center text-[11px] font-bold text-white shrink-0"
          style={{ background: profile?.avatarColor || pickAvatarColor(profile?.userId || profile?.displayName) }}
        >
          {profile?.displayName ? profile.displayName.charAt(0).toUpperCase() : <User size={13} />}
        </button>
      </div>
    </header>
  )
}

export default Navbar
