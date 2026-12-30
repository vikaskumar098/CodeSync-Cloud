import { useEffect, useRef, useState } from "react"
import {
  GripHorizontal,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneCall,
  PhoneOff,
  Volume2,
  X,
} from "lucide-react"
import { pickAvatarColor } from "../utils/helpers"

function RemoteAudioElement({ stream }) {
  const audioRef = useRef(null)
  useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream
      audioRef.current.play?.().catch(() => {})
    }
  }, [stream])
  return <audio ref={audioRef} autoPlay playsInline />
}

const STATUS_LABEL = {
  idle: "Not Connected",
  connecting: "Joining Audio...",
  connected: "Voice Live · Audio Only",
  reconnecting: "Reconnecting...",
  error: "Microphone Issue",
}

function VoiceChatPanel({
  open,
  onClose,
  roomId,
  selfProfile,
  voiceState,
  remoteStreams,
  onJoin,
  onLeave,
  onToggleMute,
}) {
  const [minimized, setMinimized] = useState(false)
  const [pos, setPos] = useState(() => ({
    x: Math.max(16, window.innerWidth - 344),
    y: 72,
  }))
  const [size, setSize] = useState({ width: 320, height: 360 })
  const dragRef = useRef(null)
  const resizeRef = useRef(null)

  useEffect(() => {
    const onPointerMove = (e) => {
      if (dragRef.current) {
        const nextX = Math.min(
          Math.max(8, e.clientX - dragRef.current.dx),
          window.innerWidth - (minimized ? 250 : size.width) - 8
        )
        const nextY = Math.min(
          Math.max(8, e.clientY - dragRef.current.dy),
          window.innerHeight - 64
        )
        setPos({ x: nextX, y: nextY })
      } else if (resizeRef.current) {
        const nextW = Math.min(Math.max(270, e.clientX - pos.x), 520)
        const nextH = Math.min(Math.max(260, e.clientY - pos.y), 560)
        setSize({ width: nextW, height: nextH })
      }
    }
    const onPointerUp = () => {
      dragRef.current = null
      resizeRef.current = null
    }
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
    }
  }, [pos.x, pos.y, size.width, minimized])

  const joined = voiceState.status === "connected" || voiceState.status === "connecting" || voiceState.status === "reconnecting"
  const totalCount = joined ? voiceState.participants.length + 1 : 0
  const activeSpeakers = [
    ...(joined && voiceState.speaking ? [{ username: selfProfile.displayName }] : []),
    ...voiceState.participants.filter((p) => p.speaking),
  ]

  // Keep hidden WebRTC audio elements mounted even while panel is closed or minimized
  const hiddenAudioElements = (
    <div className="hidden" aria-hidden="true">
      {Array.from(remoteStreams.entries()).map(([uid, stream]) => (
        <RemoteAudioElement key={uid} stream={stream} />
      ))}
    </div>
  )

  if (!open) return hiddenAudioElements

  return (
    <>
      {hiddenAudioElements}

      <div
        role="dialog"
        aria-label="Room Voice Chat"
        style={{
          left: pos.x,
          top: pos.y,
          width: minimized ? 260 : size.width,
          height: minimized ? "auto" : size.height,
        }}
        className="fixed z-50 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* DRAGGABLE HEADER */}
        <div
          onPointerDown={(e) => {
            if (e.target.closest("button")) return
            dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
          }}
          className="h-11 px-3 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal size={14} className="text-[var(--text-muted)] shrink-0" />
            <Volume2 size={14} className="text-[var(--accent-primary)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
              Voice · {roomId}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized((m) => !m)}
              aria-label={minimized ? "Maximize voice panel" : "Minimize voice panel"}
              className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              {minimized ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide voice panel"
              className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* MINIMIZED COMPACT BAR */}
        {minimized ? (
          <div className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 truncate">
              <span
                className={`w-2 h-2 rounded-full ${
                  activeSpeakers.length > 0
                    ? "bg-[#22C58B] animate-pulse"
                    : joined
                    ? "bg-[var(--accent-primary)]"
                    : "bg-[var(--text-muted)]"
                }`}
              />
              <span className="text-[var(--text-primary)] truncate">
                {joined ? `${totalCount} in voice` : "Voice Idle"}
              </span>
            </div>
            {joined ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`p-1.5 rounded-lg border ${
                    voiceState.muted
                      ? "status-error"
                      : "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--accent-primary)]"
                  }`}
                  aria-label={voiceState.muted ? "Unmute" : "Mute"}
                >
                  {voiceState.muted ? <MicOff size={13} /> : <Mic size={13} />}
                </button>
                <button
                  type="button"
                  onClick={onLeave}
                  className="p-1.5 rounded-lg bg-[#C45151] text-white"
                  aria-label="Leave voice"
                >
                  <PhoneOff size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onJoin}
                className="btn-champagne px-3 py-1 rounded-lg text-[11px]"
              >
                Join
              </button>
            )}
          </div>
        ) : (
          <>
            {/* STATUS SUB-HEADER */}
            <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">
                {STATUS_LABEL[voiceState.status] || voiceState.status}
              </span>
              <span className="font-mono text-[var(--accent-primary)]">
                {joined ? `${totalCount} / 8` : "Audio Only"}
              </span>
            </div>

            {/* PARTICIPANTS LIST */}
            <div className="flex-1 overflow-auto p-3 space-y-2 min-h-0">
              {voiceState.error && (
                <div className="rounded-xl border status-error p-2.5 text-[11px] leading-relaxed">
                  {voiceState.error}
                </div>
              )}

              {!joined ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--bg-active)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)]">
                    <Mic size={22} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Room Voice Channel
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      WebRTC audio-only peer voice. Zero video or camera access requested.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Self */}
                  <div
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-all ${
                      voiceState.speaking
                        ? "border-[#22C58B] bg-[#22C58B]/10 ring-1 ring-[#22C58B]/50"
                        : "border-[var(--border-color)] bg-[var(--bg-secondary)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{
                          background:
                            selfProfile.avatarColor || pickAvatarColor(selfProfile.userId),
                        }}
                      >
                        {(selfProfile.displayName || "Y").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {selfProfile.displayName} (You)
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {voiceState.muted
                            ? "Muted"
                            : voiceState.speaking
                            ? "Speaking..."
                            : "Connected"}
                        </p>
                      </div>
                    </div>
                    {voiceState.muted ? (
                      <MicOff size={14} className="text-[var(--status-error)] shrink-0" />
                    ) : (
                      <Mic
                        size={14}
                        className={
                          voiceState.speaking
                            ? "text-[#22C58B] shrink-0"
                            : "text-[var(--accent-primary)] shrink-0"
                        }
                      />
                    )}
                  </div>

                  {/* Remote connected voice peers */}
                  {voiceState.participants.map((p) => (
                    <div
                      key={p.userId}
                      className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-all ${
                        p.speaking
                          ? "border-[#22C58B] bg-[#22C58B]/10 ring-1 ring-[#22C58B]/50"
                          : "border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ background: p.color || pickAvatarColor(p.userId) }}
                        >
                          {(p.username || "P").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {p.username}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)]">
                            {p.muted ? "Muted" : p.speaking ? "Speaking..." : "Connected"}
                          </p>
                        </div>
                      </div>
                      {p.muted ? (
                        <MicOff size={14} className="text-[var(--status-error)] shrink-0" />
                      ) : (
                        <Mic
                          size={14}
                          className={
                            p.speaking
                              ? "text-[#22C58B] shrink-0"
                              : "text-[var(--accent-primary)] shrink-0"
                          }
                        />
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* CONTROLS FOOTER */}
            <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)] flex items-center justify-center gap-2.5 shrink-0">
              {!joined ? (
                <button
                  type="button"
                  onClick={onJoin}
                  className="btn-champagne w-full py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-2"
                >
                  <PhoneCall size={14} />
                  <span>Join Voice Chat</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                      voiceState.muted
                        ? "status-error"
                        : "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)]"
                    }`}
                  >
                    {voiceState.muted ? <MicOff size={14} /> : <Mic size={14} />}
                    <span>{voiceState.muted ? "Unmute" : "Mute"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLeave}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#C45151] hover:bg-[#ad4242] text-white inline-flex items-center gap-1.5"
                  >
                    <PhoneOff size={14} />
                    <span>Leave</span>
                  </button>
                </>
              )}
            </div>

            {/* RESIZE HANDLE */}
            <div
              onPointerDown={(e) => {
                e.stopPropagation()
                resizeRef.current = true
              }}
              aria-hidden="true"
              title="Resize panel"
              className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5 text-[var(--text-muted)]"
            >
              <span className="w-2 h-2 border-r-2 border-b-2 border-current rounded-br-[2px]" />
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default VoiceChatPanel
