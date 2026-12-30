import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import LandingPage from "./components/LandingPage"
import AuthView from "./components/AuthView"
import JoinWorkspaceView from "./components/JoinWorkspaceView"
import WorkspaceInviteModal from "./components/WorkspaceInviteModal"
import AppShell from "./components/AppShell"
import DashboardView from "./components/DashboardView"
import MainLayout from "./layouts/MainLayout"
import SettingsPanel from "./components/SettingsPanel"
import {
  AiAssistantPanel,
  GitHubPanel,
  ProfilePanel,
  TeamsPanel,
} from "./components/FeaturePanels"
import { createRoomSession } from "./utils/yjs"
import {
  DEFAULT_ROOM_ID,
  pickAvatarColor,
  sanitizeRoomId,
  sanitizeUsername,
} from "./utils/helpers"
import {
  clearRoomToken,
  getRoomToken,
  loadEditorPrefs,
  loadProfile,
  loadRoomTokens,
  loadWorkspaces,
  removeWorkspace,
  saveEditorPrefs,
  saveProfile,
  setRoomToken,
  upsertWorkspace,
} from "./utils/storage"

function parseInitialRoute() {
  const { pathname, search } = window.location
  const params = new URLSearchParams(search)
  const legacyUser = sanitizeUsername(params.get("username"))
  const legacyRoom = params.get("room")
  if (pathname === "/" && (legacyUser || legacyRoom)) {
    return `/room/${sanitizeRoomId(legacyRoom || DEFAULT_ROOM_ID)}`
  }
  return pathname || "/"
}

function App() {
  const editorRef = useRef(null)

  const [route, setRoute] = useState(parseInitialRoute)
  const [profile, setProfile] = useState(() => {
    const stored = loadProfile()
    const urlUser = sanitizeUsername(new URLSearchParams(window.location.search).get("username"))
    if (urlUser && urlUser !== stored.displayName) {
      return saveProfile({ ...stored, displayName: urlUser })
    }
    return stored
  })
  const [workspaces, setWorkspaces] = useState(loadWorkspaces)
  const [roomTokens, setRoomTokens] = useState(loadRoomTokens)
  const [editorPrefs, setEditorPrefs] = useState(loadEditorPrefs)
  const [searchQuery, setSearchQuery] = useState("")
  const [serverStatus, setServerStatus] = useState(null)
  const [languageInfo, setLanguageInfo] = useState(null)
  const [users, setUsers] = useState([])
  const [connectionStatus, setConnectionStatus] = useState("disconnected")
  const [joinNotice, setJoinNotice] = useState("")
  const [inviteModal, setInviteModal] = useState({ open: false, workspace: null, invitePath: "" })
  const [verifiedRoomKey, setVerifiedRoomKey] = useState("")
  const [checkingRoomId, setCheckingRoomId] = useState(null)

  // Determine whether current route is a live collaborative editor room
  const cleanPath = route.split("?")[0]
  const roomMatch = cleanPath.match(/^\/room\/([a-zA-Z0-9_-]{1,64})\/?$/)
  const activeRoomId = roomMatch ? roomMatch[1] : null
  const activeRoomAuth = activeRoomId ? roomTokens[activeRoomId] || getRoomToken(activeRoomId) : null
  const activeAccessToken = activeRoomAuth?.token || ""
  const urlParams = useMemo(() => {
    try {
      const qs = route.includes("?") ? route.slice(route.indexOf("?")) : window.location.search
      return new URLSearchParams(qs)
    } catch {
      return new URLSearchParams()
    }
  }, [route])
  const urlInviteCode = urlParams.get("invite") || ""
  const urlAction = urlParams.get("action") || ""
  const lastRoomId = workspaces[0]?.id || DEFAULT_ROOM_ID

  // Keep DOM data-theme synchronized with editor preference
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      editorPrefs.theme === "light" ? "light" : "dark"
    )
  }, [editorPrefs.theme])

  // Browser back/forward navigation support
  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname || "/")
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  // Fetch real server capabilities & language sandbox availability
  useEffect(() => {
    let active = true
    const pollStatus = async () => {
      try {
        const res = await fetch("/api/status")
        if (res.ok) {
          const data = await res.json()
          if (active) setServerStatus(data)
        }
      } catch {
        if (active) setServerStatus(null)
      }

      try {
        const langRes = await fetch("/api/execute/languages")
        if (langRes.ok) {
          const langData = await langRes.json()
          if (active) setLanguageInfo(langData)
        }
      } catch {
        if (active) setLanguageInfo(null)
      }
    }
    pollStatus()
    const timer = window.setInterval(pollStatus, 15000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const navigate = useCallback((path) => {
    const currentFull = `${window.location.pathname}${window.location.search}`
    if (currentFull !== path) {
      window.history.pushState({}, "", path)
    }
    setRoute(path)
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [])

  const handleAccessRevoked = useCallback(
    (roomId, reason = "Your access to this workspace is no longer valid.") => {
      if (!roomId) return
      clearRoomToken(roomId)
      setRoomTokens(loadRoomTokens())
      setVerifiedRoomKey("")
      setJoinNotice(reason)
    },
    []
  )

  const verifyStoredToken = useCallback(
    async (roomId, token) => {
      setCheckingRoomId(roomId)
      try {
        const res = await fetch(`/api/workspaces/${encodeURIComponent(roomId)}/members`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          handleAccessRevoked(roomId, data.error || "Please enter the workspace password to rejoin.")
          return false
        }
        setVerifiedRoomKey(`${roomId}:${token}`)
        return true
      } catch {
        return false
      } finally {
        setCheckingRoomId((curr) => (curr === roomId ? null : curr))
      }
    },
    [handleAccessRevoked]
  )

  // Verify stored token on room entry so stale/revoked/reset tokens bounce cleanly to JoinWorkspaceView
  useEffect(() => {
    if (!activeRoomId || !activeAccessToken) {
      setVerifiedRoomKey("")
      return
    }
    if (verifiedRoomKey === `${activeRoomId}:${activeAccessToken}`) return
    verifyStoredToken(activeRoomId, activeAccessToken)
  }, [activeRoomId, activeAccessToken, verifiedRoomKey, verifyStoredToken])

  // Create and manage isolated Yjs room session only while authorized with a verified room token
  const session = useMemo(() => {
    if (!activeRoomId || !profile.displayName || !activeAccessToken) return null
    if (verifiedRoomKey !== `${activeRoomId}:${activeAccessToken}`) return null
    return createRoomSession(activeRoomId, activeAccessToken)
  }, [activeRoomId, profile.displayName, activeAccessToken, verifiedRoomKey])

  useEffect(() => {
    if (!session) {
      setUsers([])
      setConnectionStatus("disconnected")
      return
    }

    let wasConnected = false
    const onStatus = (event) => {
      setConnectionStatus(event.status)
      if (event.status === "connected") {
        wasConnected = true
      } else if (event.status === "disconnected" && wasConnected) {
        // Browsers mask HTTP 401/403 WS upgrade rejections as close 1006 -> re-check authorization
        verifyStoredToken(session.roomId, session.accessToken)
      }
    }
    const onConnectionClose = (event) => {
      if (event?.code === 4001 || event?.code === 1008) {
        session.provider.shouldConnect = false
        session.provider.disconnect()
        handleAccessRevoked(session.roomId, event.reason || "Your access to this workspace was revoked.")
      }
    }
    session.provider.on("status", onStatus)
    session.provider.on("connection-close", onConnectionClose)
    session.provider.connect()

    const updateUsers = () => {
      const list = []
      session.provider.awareness.getStates().forEach((state, clientId) => {
        if (state?.user?.username) {
          list.push({
            clientId,
            userId: state.user.userId || String(clientId),
            username: state.user.username,
            color: state.user.color || pickAvatarColor(state.user.userId || state.user.username),
            activeFile: state.cursor?.file || null,
          })
        }
      })
      setUsers(list)
    }

    session.provider.awareness.on("change", updateUsers)
    updateUsers()

    const onBeforeUnload = () => session.provider.awareness.setLocalStateField("user", null)
    window.addEventListener("beforeunload", onBeforeUnload)

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      session.provider.off("status", onStatus)
      session.provider.off("connection-close", onConnectionClose)
      session.provider.awareness.off("change", updateUsers)
      session.destroy()
    }
  }, [session, handleAccessRevoked, verifyStoredToken])

  // Keep Yjs Awareness synced when user updates their profile name, stable userId, or avatar color
  useEffect(() => {
    if (!session || !profile.displayName) return
    session.provider.awareness.setLocalStateField("user", {
      userId: profile.userId,
      username: profile.displayName,
      color: profile.avatarColor || pickAvatarColor(profile.userId),
    })
  }, [session, profile.userId, profile.displayName, profile.avatarColor])

  const handleEnterSession = useCallback(
    (displayName, roomId) => {
      const saved = saveProfile({ ...profile, displayName })
      setProfile(saved)
      setJoinNotice("")
      navigate(`/room/${roomId}`)
    },
    [profile, navigate]
  )

  const handleOpenWorkspace = useCallback(
    (id) => {
      setJoinNotice("")
      navigate(`/room/${id}`)
    },
    [navigate]
  )

  const handleWorkspaceCreated = useCallback(
    ({ workspace, accessToken, invitePath, ownerDisplayName }) => {
      if (ownerDisplayName && ownerDisplayName !== profile.displayName) {
        setProfile(saveProfile({ ...profile, displayName: ownerDisplayName }))
      }
      setRoomToken(workspace.roomId, {
        token: accessToken,
        role: "owner",
        workspaceName: workspace.workspaceName,
        projectName: workspace.projectName,
        inviteCode: workspace.inviteCode,
      })
      setRoomTokens(loadRoomTokens())
      setVerifiedRoomKey(`${workspace.roomId}:${accessToken}`)
      setWorkspaces((prev) =>
        upsertWorkspace(prev, {
          id: workspace.roomId,
          name: workspace.workspaceName,
          projectName: workspace.projectName,
          role: "owner",
          visibility: "PRIVATE",
          inviteCode: workspace.inviteCode,
        })
      )
      setJoinNotice("")
      navigate(`/room/${workspace.roomId}`)
      setInviteModal({ open: true, workspace, invitePath })
    },
    [profile, navigate]
  )

  const handleJoinedWorkspace = useCallback(
    ({ workspace, accessToken, role, displayName }) => {
      if (displayName && displayName !== profile.displayName) {
        setProfile(saveProfile({ ...profile, displayName }))
      }
      setRoomToken(workspace.roomId, {
        token: accessToken,
        role,
        workspaceName: workspace.workspaceName,
        projectName: workspace.projectName,
        inviteCode: workspace.inviteCode,
      })
      setRoomTokens(loadRoomTokens())
      setVerifiedRoomKey(`${workspace.roomId}:${accessToken}`)
      setWorkspaces((prev) =>
        upsertWorkspace(prev, {
          id: workspace.roomId,
          name: workspace.workspaceName,
          projectName: workspace.projectName,
          role,
          visibility: "PRIVATE",
          inviteCode: workspace.inviteCode,
        })
      )
      setJoinNotice("")
      navigate(`/room/${workspace.roomId}`)
    },
    [profile, navigate]
  )

  const handleTokenUpdated = useCallback(
    (roomId, nextToken, nextWorkspace, invitePath) => {
      if (!nextToken || !roomId) return
      setRoomToken(roomId, {
        token: nextToken,
        role: "owner",
        workspaceName: nextWorkspace?.workspaceName || roomId,
        projectName: nextWorkspace?.projectName || "",
        inviteCode: nextWorkspace?.inviteCode || "",
      })
      setRoomTokens(loadRoomTokens())
      setVerifiedRoomKey(`${roomId}:${nextToken}`)
      if (nextWorkspace) {
        setWorkspaces((prev) =>
          upsertWorkspace(prev, {
            id: roomId,
            name: nextWorkspace.workspaceName,
            projectName: nextWorkspace.projectName,
            role: "owner",
            visibility: "PRIVATE",
            inviteCode: nextWorkspace.inviteCode,
          })
        )
        if (invitePath) {
          setInviteModal({ open: true, workspace: nextWorkspace, invitePath })
        }
      }
    },
    []
  )

  const handleDeleteWorkspace = useCallback((id) => {
    clearRoomToken(id)
    setRoomTokens(loadRoomTokens())
    setWorkspaces((prev) => removeWorkspace(prev, id))
  }, [])

  const handleSaveProfile = useCallback((nextProfile) => {
    setProfile(saveProfile(nextProfile))
  }, [])

  const handleUpdatePrefs = useCallback((patch) => {
    setEditorPrefs((prev) => saveEditorPrefs({ ...prev, ...patch }))
  }, [])

  const handleToggleTheme = useCallback(() => {
    setEditorPrefs((prev) =>
      saveEditorPrefs({ ...prev, theme: prev.theme === "light" ? "vs-dark" : "light" })
    )
  }, [])

  // =========================
  // ROUTE VIEWS
  // =========================
  if (cleanPath === "/" || cleanPath === "") {
    return (
      <LandingPage
        onNavigate={navigate}
        serverStatus={serverStatus}
        profile={profile}
        onJoinedWorkspace={handleJoinedWorkspace}
      />
    )
  }

  if (cleanPath === "/login" || cleanPath === "/register") {
    return (
      <AuthView
        mode={cleanPath === "/register" ? "register" : "login"}
        onNavigate={navigate}
        onEnterSession={handleEnterSession}
        defaultRoomId={lastRoomId}
        serverStatus={serverStatus}
      />
    )
  }

  if (activeRoomId) {
    if (!activeAccessToken || !profile.displayName || verifiedRoomKey !== `${activeRoomId}:${activeAccessToken}`) {
      if (activeAccessToken && profile.displayName && checkingRoomId === activeRoomId) {
        return (
          <div className="min-h-screen bg-app-atmosphere flex items-center justify-center p-6 text-sm text-[var(--text-secondary)]">
            Verifying private workspace access...
          </div>
        )
      }
      return (
        <>
          <JoinWorkspaceView
            initialRoomId={activeRoomId}
            inviteCode={urlInviteCode}
            profile={profile}
            notice={joinNotice}
            onNavigate={navigate}
            onJoined={handleJoinedWorkspace}
          />
          <WorkspaceInviteModal
            open={inviteModal.open}
            workspace={inviteModal.workspace}
            invitePath={inviteModal.invitePath}
            onClose={() => setInviteModal({ open: false, workspace: null, invitePath: "" })}
            onEnterWorkspace={(ws) => {
              setInviteModal({ open: false, workspace: null, invitePath: "" })
              navigate(`/room/${ws.roomId || ws.id}`)
            }}
          />
        </>
      )
    }

    if (session) {
      return (
        <>
          <MainLayout
            session={session}
            users={users}
            connectionStatus={connectionStatus}
            editorRef={editorRef}
            profile={profile}
            editorPrefs={editorPrefs}
            onUpdatePrefs={handleUpdatePrefs}
            serverStatus={serverStatus}
            languageInfo={languageInfo}
            onNavigate={navigate}
            roomAuth={{
              accessToken: activeAccessToken,
              role: activeRoomAuth?.role || "collaborator",
              workspaceName: activeRoomAuth?.workspaceName || activeRoomId,
              projectName: activeRoomAuth?.projectName || "",
              inviteCode: activeRoomAuth?.inviteCode || "",
            }}
            onTokenUpdated={(nextToken, nextWs, nextInvitePath) =>
              handleTokenUpdated(activeRoomId, nextToken, nextWs, nextInvitePath)
            }
            onOpenInvite={(ws, invitePath) =>
              setInviteModal({ open: true, workspace: ws, invitePath })
            }
            onAccessRevoked={(reason) => handleAccessRevoked(activeRoomId, reason)}
          />
          <WorkspaceInviteModal
            open={inviteModal.open}
            workspace={inviteModal.workspace}
            invitePath={inviteModal.invitePath}
            onClose={() => setInviteModal({ open: false, workspace: null, invitePath: "" })}
            enterLabel="Back to Workspace"
            onEnterWorkspace={() => setInviteModal({ open: false, workspace: null, invitePath: "" })}
          />
        </>
      )
    }
  }

  // Authenticated / App Shell views
  const appPage = (() => {
    if (cleanPath === "/workspaces") {
      return (
        <DashboardView
          mode="workspaces"
          profile={profile}
          workspaces={workspaces}
          searchQuery={searchQuery}
          serverStatus={serverStatus}
          autoOpenCreate={urlAction === "create"}
          onAutoOpenHandled={() => navigate("/workspaces")}
          onOpenWorkspace={handleOpenWorkspace}
          onWorkspaceCreated={handleWorkspaceCreated}
          onDeleteWorkspace={handleDeleteWorkspace}
          onNavigate={navigate}
        />
      )
    }
    if (cleanPath === "/ai") {
      return <AiAssistantPanel serverStatus={serverStatus} />
    }
    if (cleanPath === "/github") {
      return <GitHubPanel serverStatus={serverStatus} />
    }
    if (cleanPath === "/teams") {
      return <TeamsPanel activeRoomId={lastRoomId} onlineUsers={users} />
    }
    if (cleanPath === "/profile") {
      return <ProfilePanel profile={profile} onSaveProfile={handleSaveProfile} />
    }
    if (cleanPath === "/settings") {
      return (
        <SettingsPanel
          editorPrefs={editorPrefs}
          onUpdatePrefs={handleUpdatePrefs}
          showDangerZone={false}
        />
      )
    }
    return (
      <DashboardView
        mode="dashboard"
        profile={profile}
        workspaces={workspaces}
        searchQuery={searchQuery}
        serverStatus={serverStatus}
        autoOpenCreate={urlAction === "create"}
        onAutoOpenHandled={() => navigate("/dashboard")}
        onOpenWorkspace={handleOpenWorkspace}
        onWorkspaceCreated={handleWorkspaceCreated}
        onDeleteWorkspace={handleDeleteWorkspace}
        onNavigate={navigate}
      />
    )
  })()

  return (
    <>
      <AppShell
        route={cleanPath}
        onNavigate={navigate}
        profile={profile}
        searchQuery={searchQuery}
        onSearchChange={cleanPath === "/dashboard" || cleanPath === "/workspaces" ? setSearchQuery : undefined}
        serverStatus={serverStatus}
        activeRoomId={lastRoomId}
        theme={editorPrefs.theme}
        onToggleTheme={handleToggleTheme}
      >
        {appPage}
      </AppShell>
      <WorkspaceInviteModal
        open={inviteModal.open}
        workspace={inviteModal.workspace}
        invitePath={inviteModal.invitePath}
        onClose={() => setInviteModal({ open: false, workspace: null, invitePath: "" })}
        onEnterWorkspace={(ws) => {
          setInviteModal({ open: false, workspace: null, invitePath: "" })
          navigate(`/room/${ws.roomId || ws.id}`)
        }}
      />
    </>
  )
}

export default App
