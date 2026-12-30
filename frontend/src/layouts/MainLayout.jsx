import { useCallback, useEffect, useRef, useState } from "react"
import Navbar from "../components/Navbar"
import Sidebar from "../components/Sidebar"
import CollaborationSidebar from "../components/CollaborationSidebar"
import EditorPanel from "../components/EditorPanel"
import TerminalPanel from "../components/TerminalPanel"
import SettingsPanel from "../components/SettingsPanel"
import VoiceChatPanel from "../components/VoiceChatPanel"
import { DEFAULT_FILE_NAME } from "../utils/yjs"
import { mapFileToExecutionLanguage } from "../utils/helpers"
import { VoiceClient } from "../utils/voiceClient"

const EMPTY_VOICE_STATE = {
  status: "idle",
  error: null,
  muted: false,
  speaking: false,
  participants: [],
}

function MainLayout({
  session,
  users,
  connectionStatus,
  editorRef,
  profile,
  editorPrefs,
  onUpdatePrefs,
  serverStatus,
  languageInfo,
  onNavigate,
  roomAuth,
  onTokenUpdated,
  onOpenInvite,
  onAccessRevoked,
}) {
  const [activeTab, setActiveTab] = useState("files")
  const [activeFile, setActiveFile] = useState(DEFAULT_FILE_NAME)
  const [openTabs, setOpenTabs] = useState([DEFAULT_FILE_NAME])
  const [activeCode, setActiveCode] = useState("")
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [selectedLanguage, setSelectedLanguage] = useState(() =>
    mapFileToExecutionLanguage(DEFAULT_FILE_NAME)
  )
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [showTerminal, setShowTerminal] = useState(true)
  const [terminalTab, setTerminalTab] = useState("output")
  const [stdin, setStdin] = useState("")
  const [isRunning, setIsRunning] = useState(false)
  const [executionResult, setExecutionResult] = useState(null)
  const [executionHistory, setExecutionHistory] = useState([])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [savedPulse, setSavedPulse] = useState(false)
  const [followTarget, setFollowTarget] = useState(null)
  const [activityEvents, setActivityEvents] = useState([])

  // Audio-only WebRTC Voice Chat state
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [voiceState, setVoiceState] = useState(EMPTY_VOICE_STATE)
  const [remoteStreams, setRemoteStreams] = useState(() => new Map())
  const voiceClientRef = useRef(null)

  const prevLengthRef = useRef(session.yChat.length)
  const prevUsersRef = useRef(new Map())

  const pushActivity = useCallback((text) => {
    setActivityEvents((prev) =>
      [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text,
          time: new Date().toLocaleTimeString(),
        },
        ...prev,
      ].slice(0, 30)
    )
  }, [])

  // Reset tab state cleanly when switching rooms
  useEffect(() => {
    setActiveFile(DEFAULT_FILE_NAME)
    setOpenTabs([DEFAULT_FILE_NAME])
    setSelectedLanguage(mapFileToExecutionLanguage(DEFAULT_FILE_NAME))
    prevLengthRef.current = session.yChat.length
    setUnreadMessages(0)
    setActivityEvents([])
    prevUsersRef.current = new Map()
  }, [session])

  // Track real join / leave activity notifications
  useEffect(() => {
    const prev = prevUsersRef.current
    const curr = new Map()
    for (const u of users) {
      const key = u.userId || String(u.clientId)
      curr.set(key, u.username)
      if (!prev.has(key) && prev.size > 0) {
        pushActivity(`${u.username} joined the room.`)
      }
    }
    for (const [key, name] of prev.entries()) {
      if (!curr.has(key)) {
        pushActivity(`${name} left the room.`)
      }
    }
    prevUsersRef.current = curr
  }, [users, pushActivity])

  // Remote unread chat tracking
  useEffect(() => {
    const observeChat = (event) => {
      const currentLength = session.yChat.length
      const delta = currentLength - prevLengthRef.current
      prevLengthRef.current = currentLength
      if (delta > 0 && event.transaction.local === false) {
        setUnreadMessages((prev) => prev + delta)
      }
    }
    session.yChat.observe(observeChat)
    return () => session.yChat.unobserve(observeChat)
  }, [session])

  // Cleanly initialize & tear down audio-only VoiceClient per room & token
  useEffect(() => {
    const client = new VoiceClient({
      roomId: session.roomId,
      accessToken: roomAuth?.accessToken || session.accessToken,
      userId: profile.userId,
      username: profile.displayName,
      color: profile.avatarColor,
      onChange: setVoiceState,
      onRemoteStream: (uid, stream) => {
        setRemoteStreams((prev) => {
          const next = new Map(prev)
          next.set(uid, stream)
          return next
        })
      },
      onRemoteStreamRemoved: (uid) => {
        setRemoteStreams((prev) => {
          const next = new Map(prev)
          next.delete(uid)
          return next
        })
      },
      onAccessRevoked: (reason) => {
        onAccessRevoked?.(reason)
      },
    })
    voiceClientRef.current = client
    return () => {
      client.leave()
      voiceClientRef.current = null
      setRemoteStreams(new Map())
      setVoiceState(EMPTY_VOICE_STATE)
    }
  }, [session.roomId, session.accessToken, roomAuth?.accessToken, profile.userId, profile.displayName, profile.avatarColor, onAccessRevoked])

  const handleSave = useCallback(() => {
    setSavedPulse(true)
    window.setTimeout(() => setSavedPulse(false), 1600)
  }, [])

  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey
      if (!mod) return
      if (e.key.toLowerCase() === "s") {
        e.preventDefault()
        handleSave()
      } else if (e.key.toLowerCase() === "b") {
        e.preventDefault()
        setSidebarCollapsed((prev) => !prev)
      } else if (e.key === "`") {
        e.preventDefault()
        setShowTerminal((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleSave])

  const handleSelectFile = useCallback((fileName) => {
    setActiveFile(fileName)
    setSelectedLanguage(mapFileToExecutionLanguage(fileName))
    setOpenTabs((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]))
  }, [])

  const handleCloseTab = useCallback(
    (fileName) => {
      setOpenTabs((prev) => {
        if (prev.length <= 1) return prev
        const next = prev.filter((t) => t !== fileName)
        if (activeFile === fileName) {
          const fallback = next[next.length - 1]
          setActiveFile(fallback)
          setSelectedLanguage(mapFileToExecutionLanguage(fallback))
        }
        return next
      })
    },
    [activeFile]
  )

  const handleJumpToLine = useCallback(
    (line, column = 1) => {
      const editor = editorRef.current
      if (!editor) return
      editor.revealLineInCenter(line)
      editor.setPosition({ lineNumber: line, column })
      editor.focus()
    },
    [editorRef]
  )

  const handleJumpToMatch = useCallback(
    (fileName, line, column) => {
      handleSelectFile(fileName)
      window.setTimeout(() => handleJumpToLine(line, column), 80)
    },
    [handleSelectFile, handleJumpToLine]
  )

  const handleFollowUser = useCallback(
    (user) => {
      if (user.activeFile && session.yFiles.has(user.activeFile)) {
        handleSelectFile(user.activeFile)
      }
      setFollowTarget({ userId: user.userId, seq: Date.now() })
    },
    [handleSelectFile, session.yFiles]
  )

  const handleRunCode = useCallback(async () => {
    if (isRunning) return
    const code = editorRef.current?.getValue?.() ?? activeCode
    setShowTerminal(true)
    setTerminalTab("output")
    setIsRunning(true)

    try {
      const headers = { "Content-Type": "application/json" }
      const token = roomAuth?.accessToken || session.accessToken
      if (token) headers.Authorization = `Bearer ${token}`
      const res = await fetch("/api/execute", {
        method: "POST",
        headers,
        body: JSON.stringify({
          language: selectedLanguage,
          code,
          stdin,
          roomId: session.roomId,
          username: profile.displayName,
          fileName: activeFile,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401 || res.status === 403) {
        onAccessRevoked?.(data.error || "Your workspace access is no longer valid.")
        return
      }
      const entry = {
        success: Boolean(data.success),
        executionId: data.executionId || `local-${Date.now()}`,
        language: data.language || selectedLanguage,
        status: data.status || (res.ok ? "completed" : "unavailable"),
        compiled: data.compiled ?? null,
        stdout: data.stdout || "",
        stderr: data.stderr || "",
        exitCode: data.exitCode ?? null,
        durationMs: data.durationMs || 0,
        error: data.error || null,
        executedBy: data.executedBy || profile.displayName,
        roomId: data.roomId || session.roomId,
        timestamp: data.timestamp || Date.now(),
      }
      setExecutionResult(entry)
      setExecutionHistory((prev) => [entry, ...prev].slice(0, 12))
      pushActivity(`${profile.displayName} ran ${entry.language} (${entry.status}).`)
      if (entry.status === "compile_error" && entry.stderr) {
        setTerminalTab("problems")
      }
    } catch {
      const entry = {
        success: false,
        executionId: `net-${Date.now()}`,
        language: selectedLanguage,
        status: "unavailable",
        compiled: null,
        stdout: "",
        stderr: "",
        exitCode: null,
        durationMs: 0,
        error: "Unable to reach the backend execution API. Check that backend/server.js is running.",
        executedBy: profile.displayName,
        roomId: session.roomId,
        timestamp: Date.now(),
      }
      setExecutionResult(entry)
      setExecutionHistory((prev) => [entry, ...prev].slice(0, 12))
    } finally {
      setIsRunning(false)
    }
  }, [isRunning, editorRef, activeCode, selectedLanguage, stdin, session.roomId, session.accessToken, roomAuth?.accessToken, profile.displayName, activeFile, pushActivity, onAccessRevoked])

  const handleClearChat = () => {
    if (window.confirm("Clear all chat messages for everyone in this room?")) {
      session.yChat.delete(0, session.yChat.length)
    }
  }

  const voiceActive =
    voiceState.status === "connected" ||
    voiceState.status === "connecting" ||
    voiceState.status === "reconnecting"
  const voiceCount = voiceActive ? voiceState.participants.length + 1 : 0

  return (
    <main className="h-screen flex flex-col overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      <Navbar
        users={users}
        roomId={session.roomId}
        activeFile={activeFile}
        connectionStatus={connectionStatus}
        selectedLanguage={selectedLanguage}
        onSelectLanguage={setSelectedLanguage}
        languageInfo={languageInfo}
        isRunning={isRunning}
        onSave={handleSave}
        onRunCode={handleRunCode}
        onNavigate={onNavigate}
        savedPulse={savedPulse}
        theme={editorPrefs.theme}
        onToggleTheme={() =>
          onUpdatePrefs({ theme: editorPrefs.theme === "light" ? "vs-dark" : "light" })
        }
        voiceCount={voiceCount}
        voiceActive={voiceActive}
        onToggleVoicePanel={() => setVoiceOpen((prev) => !prev)}
        onOpenInvite={() =>
          onOpenInvite?.(
            {
              roomId: session.roomId,
              workspaceName: roomAuth?.workspaceName || session.roomId,
              projectName: roomAuth?.projectName || "",
              inviteCode: roomAuth?.inviteCode || "",
            },
            roomAuth?.inviteCode
              ? `/room/${session.roomId}?invite=${encodeURIComponent(roomAuth.inviteCode)}`
              : `/room/${session.roomId}`
          )
        }
        profile={profile}
      />

      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar
          session={session}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeFile={activeFile}
          onSelectFile={handleSelectFile}
          onJumpToMatch={handleJumpToMatch}
          languageInfo={languageInfo}
          sidebarCollapsed={sidebarCollapsed}
          onNavigate={onNavigate}
        />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {activeTab === "settings" ? (
            <div className="h-full overflow-auto bg-[var(--bg-main)]">
              <SettingsPanel
                editorPrefs={editorPrefs}
                onUpdatePrefs={onUpdatePrefs}
                onClearChat={handleClearChat}
                showDangerZone
              />
            </div>
          ) : (
            <>
              <EditorPanel
                session={session}
                editorRef={editorRef}
                activeFile={activeFile}
                openTabs={openTabs}
                onSelectTab={handleSelectFile}
                onCloseTab={handleCloseTab}
                editorPrefs={editorPrefs}
                localUserId={profile.userId}
                onActiveCodeChange={setActiveCode}
                onCursorChange={setCursor}
                followTarget={followTarget}
              />
              {showTerminal && (
                <TerminalPanel
                  activeTab={terminalTab}
                  setActiveTab={setTerminalTab}
                  stdin={stdin}
                  setStdin={setStdin}
                  isRunning={isRunning}
                  executionResult={executionResult}
                  executionHistory={executionHistory}
                  onClear={() => setExecutionResult(null)}
                  onJumpToLine={handleJumpToLine}
                />
              )}
            </>
          )}
        </div>

        <CollaborationSidebar
          session={session}
          username={profile.displayName}
          localUserId={profile.userId}
          users={users}
          voiceState={voiceState}
          activityEvents={activityEvents}
          activeFile={activeFile}
          activeCode={activeCode}
          serverStatus={serverStatus}
          unreadMessages={unreadMessages}
          onClearUnread={() => setUnreadMessages(0)}
          onFollowUser={handleFollowUser}
          roomAuth={roomAuth}
          onTokenUpdated={onTokenUpdated}
          onOpenInvite={onOpenInvite}
          onAccessRevoked={onAccessRevoked}
        />
      </div>

      {/* FLOATING DRAGGABLE & RESIZABLE AUDIO-ONLY VOICE CHAT PANEL */}
      <VoiceChatPanel
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        roomId={session.roomId}
        selfProfile={profile}
        voiceState={voiceState}
        remoteStreams={remoteStreams}
        onJoin={() => voiceClientRef.current?.join()}
        onLeave={() => voiceClientRef.current?.leave()}
        onToggleMute={() => voiceClientRef.current?.toggleMute()}
      />

      {/* STATUS BAR */}
      <footer className="h-6 px-3 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] text-[10px] font-mono flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 truncate">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connectionStatus === "connected"
                  ? "bg-[var(--status-success)]"
                  : connectionStatus === "connecting"
                  ? "bg-[var(--status-warning)]"
                  : "bg-[var(--status-error)]"
              }`}
            />
            <span className="capitalize">{connectionStatus}</span>
          </span>
          <span className="hidden sm:inline">{session.roomId}</span>
          {voiceActive && <span className="text-[#22C58B]">● Voice ({voiceCount})</span>}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span>
            Ln {cursor.line}, Col {cursor.column}
          </span>
          <span className="hidden sm:inline">UTF-8</span>
          <span className="uppercase">{selectedLanguage}</span>
          <span className="text-[var(--accent-primary)] font-sans font-medium">
            {editorPrefs.theme === "light" ? "Ivory Light" : "Graphite Dark"}
          </span>
        </div>
      </footer>
    </main>
  )
}

export default MainLayout
