import { useState } from "react"
import {
  Activity,
  Crosshair,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Sparkles,
  Users,
} from "lucide-react"
import { pickAvatarColor } from "../utils/helpers"
import { AiAssistantPanel } from "./FeaturePanels"
import ChatPanel from "./ChatPanel"
import WorkspaceSecurityPanel from "./WorkspaceSecurityPanel"

function CollaborationSidebar({
  session,
  username,
  localUserId,
  users,
  voiceState,
  activityEvents = [],
  activeFile,
  activeCode,
  serverStatus,
  unreadMessages,
  onClearUnread,
  onFollowUser,
  roomAuth,
  onTokenUpdated,
  onOpenInvite,
  onAccessRevoked,
}) {
  const [rightTab, setRightTab] = useState("participants")

  const voiceByUserId = new Map(
    (voiceState?.participants || []).map((p) => [p.userId, p])
  )

  const handleTab = (id) => {
    setRightTab(id)
    if (id === "chat") onClearUnread?.()
  }

  return (
    <aside className="hidden lg:flex w-80 border-l border-[var(--border-color)] bg-[var(--bg-sidebar)] flex-col shrink-0 overflow-hidden">
      {/* Tabs */}
      <div className="h-10 px-2 border-b border-[var(--border-color)] flex items-center gap-1 shrink-0">
        {[
          { id: "participants", label: "Room", icon: Users, count: users.length },
          { id: "chat", label: "Chat", icon: MessageSquare, count: rightTab !== "chat" ? unreadMessages : 0 },
          { id: "ai", label: "AI", icon: Sparkles },
          { id: "activity", label: "Feed", icon: Activity },
          { id: "security", label: "Lock", icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon
          const active = rightTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTab(tab.id)}
              title={tab.label}
              className={`flex-1 h-8 rounded-lg text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors px-1 ${
                active
                  ? "bg-[var(--bg-active)] text-[var(--text-primary)] border border-[var(--border-strong)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent"
              }`}
            >
              <Icon size={12} />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="min-w-[14px] h-3.5 px-1 rounded-full bg-[var(--badge-count-bg)] text-[var(--badge-count-fg)] text-[9px] font-bold inline-flex items-center justify-center">
                  {tab.count > 9 ? "9+" : tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto min-h-0">
        {rightTab === "participants" && (
          <div className="p-3.5 space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-semibold">
                Connected ({users.length})
              </p>
              <span className="text-[10px] text-[var(--status-success)]">● Live</span>
            </div>

            <div className="space-y-2">
              {users.map((u, idx) => {
                const isSelf = u.userId && u.userId === localUserId
                const vp = isSelf
                  ? voiceState?.status === "connected"
                    ? { muted: voiceState.muted, speaking: voiceState.speaking }
                    : null
                  : voiceByUserId.get(u.userId)
                const avatarBg = /^#[0-9a-f]{6}$/i.test(u.color || "")
                  ? u.color
                  : pickAvatarColor(u.userId || u.username)

                return (
                  <div
                    key={u.clientId ?? idx}
                    className={`rounded-xl border p-2.5 space-y-2 transition-all ${
                      vp?.speaking
                        ? "border-[#22C58B] bg-[#22C58B]/10"
                        : "border-[var(--border-color)] bg-[var(--bg-panel)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 border-2"
                          style={{ background: avatarBg, borderColor: vp?.speaking ? "#22C58B" : "transparent" }}
                        >
                          {(u.username || "G").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {u.username} {isSelf ? "(You)" : ""}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] truncate font-mono">
                            {u.activeFile ? `Editing ${u.activeFile}` : "Online"}
                          </p>
                        </div>
                      </div>

                      {vp && (
                        <span className="shrink-0" title={vp.muted ? "Muted in voice" : vp.speaking ? "Speaking" : "In voice"}>
                          {vp.muted ? (
                            <MicOff size={13} className="text-[var(--status-error)]" />
                          ) : (
                            <Mic size={13} className={vp.speaking ? "text-[#22C58B]" : "text-[var(--accent-primary)]"} />
                          )}
                        </span>
                      )}
                    </div>

                    {!isSelf && u.userId && (
                      <button
                        type="button"
                        onClick={() => onFollowUser?.(u)}
                        className="w-full py-1 rounded-lg border border-[var(--border-color)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1"
                      >
                        <Crosshair size={11} />
                        <span>Follow Cursor</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {rightTab === "chat" && <ChatPanel yChat={session.yChat} username={username} />}

        {rightTab === "ai" && (
          <AiAssistantPanel
            activeFile={activeFile}
            activeCode={activeCode}
            serverStatus={serverStatus}
            compact
          />
        )}

        {rightTab === "activity" && (
          <div className="p-3.5 space-y-2.5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-semibold">
              Room Activity
            </p>
            {activityEvents.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Join, leave, and run events will appear here.
              </p>
            ) : (
              activityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-[var(--bg-panel)] border border-[var(--border-color)] p-2.5 text-[11px] space-y-0.5"
                >
                  <p className="text-[var(--text-primary)]">{ev.text}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{ev.time}</p>
                </div>
              ))
            )}
          </div>
        )}

        {rightTab === "security" && (
          <WorkspaceSecurityPanel
            roomId={session.roomId}
            accessToken={roomAuth?.accessToken || session.accessToken}
            role={roomAuth?.role}
            localUserId={localUserId}
            onTokenUpdated={onTokenUpdated}
            onOpenInvite={onOpenInvite}
            onWorkspaceClosed={(reason) => onAccessRevoked?.(reason)}
          />
        )}
      </div>
    </aside>
  )
}

export default CollaborationSidebar
