import { useState } from "react"
import {
  ArrowUpRight,
  FolderKanban,
  GitBranch,
  Home,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from "lucide-react"
import BrandMark from "./BrandMark"
import { pickAvatarColor } from "../utils/helpers"

const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: Home },
  { path: "/workspaces", label: "Workspaces", icon: FolderKanban },
  { path: "/ai", label: "AI Assistant", icon: Sparkles },
  { path: "/github", label: "GitHub", icon: GitBranch },
  { path: "/teams", label: "Teams", icon: Users },
  { path: "/settings", label: "Settings", icon: Settings },
  { path: "/profile", label: "Profile", icon: User },
]

function AppShell({
  route,
  onNavigate,
  profile,
  searchQuery = "",
  onSearchChange,
  serverStatus,
  activeRoomId,
  theme,
  onToggleTheme,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const displayName = profile?.displayName || "Guest Developer"
  const avatarBg = profile?.avatarColor || pickAvatarColor(displayName)
  const backendOnline = serverStatus?.service === "CodeSync-Cloud"

  const renderNav = (onAfterClick) => (
    <nav className="space-y-1.5" aria-label="Workspace navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = route === item.path
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => {
              onNavigate(item.path)
              onAfterClick?.()
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors border ${
              active
                ? "bg-[var(--bg-active)] text-[var(--text-primary)] border-[var(--border-strong)] font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-transparent"
            }`}
          >
            <Icon
              size={17}
              className={active ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)]"}
            />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] px-4 py-5">
        <div className="px-2 mb-7">
          <button type="button" onClick={() => onNavigate("/")} aria-label="Go to Landing Page">
            <BrandMark size={30} />
          </button>
        </div>

        <div className="flex-1">{renderNav()}</div>

        {/* Open Active IDE Shortcut */}
        <div className="mt-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-panel)] p-4 space-y-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent-primary)] font-semibold">
              Live Editor
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 truncate font-mono">
              /room/{activeRoomId || "monaco-demo"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(`/room/${activeRoomId || "monaco-demo"}`)}
            className="btn-champagne w-full py-2 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
          >
            <span>Open IDE</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        {/* User Footer */}
        <button
          type="button"
          onClick={() => onNavigate("/profile")}
          className="mt-4 flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] transition-colors text-left"
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0 border border-[var(--border-strong)]"
            style={{ background: avatarBg }}
          >
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{displayName}</p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {profile?.role || "Guest Session"}
            </p>
          </div>
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 backdrop-blur-sm"
            style={{ background: "var(--overlay-backdrop)" }}
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <BrandMark size={28} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Close navigation"
              >
                <X size={19} />
              </button>
            </div>
            {renderNav(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-app-atmosphere">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-color)] glass px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-color)] text-[var(--text-primary)]"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            {onSearchChange ? (
              <div className="relative flex-1 min-w-0">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search workspaces..."
                  className="w-full cs-input rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm"
                />
              </div>
            ) : (
              <span className="text-sm text-[var(--text-secondary)] font-medium truncate">
                CodeSync-Cloud Studio
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] ${
                backendOnline ? "status-success" : "status-warning"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendOnline ? "bg-[var(--status-success)]" : "bg-[var(--status-warning)]"
                }`}
              />
              <span>{backendOnline ? "API Online" : "Offline Check"}</span>
            </div>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                title={theme === "light" ? "Switch to Emerald Dark" : "Switch to Ivory Light"}
                aria-label={theme === "light" ? "Switch to Emerald Dark" : "Switch to Ivory Light"}
                className="p-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
              >
                {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] px-2.5 py-1.5 hidden sm:inline"
            >
              Landing
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

export default AppShell
