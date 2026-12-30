import { useMemo, useState } from "react"
import {
  Blocks,
  Files,
  GitBranch,
  Search,
  Settings,
} from "lucide-react"
import FileExplorer from "./FileExplorer"
import { getAllFileEntries } from "../utils/yjs"
import { searchWorkspaceEntries } from "../utils/helpers"

function Sidebar({
  session,
  activeTab,
  setActiveTab,
  activeFile,
  onSelectFile,
  onJumpToMatch,
  languageInfo,
  sidebarCollapsed,
  onNavigate,
}) {
  const [searchQuery, setSearchQuery] = useState("")
  const hasDrawer =
    !sidebarCollapsed && (activeTab === "files" || activeTab === "search" || activeTab === "extensions")

  const searchResults = useMemo(() => {
    if (activeTab !== "search" || !searchQuery.trim()) return []
    return searchWorkspaceEntries(getAllFileEntries(session), searchQuery)
  }, [activeTab, searchQuery, session])

  const tabs = [
    { id: "files", label: "Explorer", icon: Files },
    { id: "search", label: "Search", icon: Search },
    { id: "source", label: "Source Control", icon: GitBranch },
    { id: "extensions", label: "Runtimes", icon: Blocks },
    { id: "settings", label: "Settings", icon: Settings },
  ]

  const handleTabClick = (tabId) => {
    if (tabId === "source") {
      onNavigate("/github")
      return
    }
    setActiveTab(tabId)
  }

  return (
    <aside
      className={`${
        hasDrawer ? "w-[244px] sm:w-[272px]" : "w-14"
      } border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] flex shrink-0 transition-[width] duration-200`}
    >
      {/* ACTIVITY BAR */}
      <div className="w-14 border-r border-[var(--border-subtle)] flex flex-col items-center py-3 gap-2 bg-[var(--bg-activity)] shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id)}
              title={tab.label}
              aria-label={tab.label}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors border ${
                isActive
                  ? "bg-[var(--bg-active)] text-[var(--accent-primary)] border-[var(--border-strong)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-transparent"
              }`}
            >
              <Icon size={18} />
            </button>
          )
        })}
      </div>

      {/* DRAWER */}
      {hasDrawer && (
        <div className="flex-1 overflow-auto min-w-0 bg-[var(--bg-sidebar)]">
          {activeTab === "files" && (
            <FileExplorer
              session={session}
              activeFile={activeFile}
              onSelectFile={onSelectFile}
            />
          )}

          {activeTab === "search" && (
            <div className="p-3 space-y-3">
              <h2 className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent-primary)] font-semibold px-1">
                Search Workspace
              </h2>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all files..."
                className="w-full rounded-lg cs-input px-3 py-1.5 text-xs"
              />
              <div className="space-y-1.5">
                {!searchQuery.trim() && (
                  <p className="text-xs text-[var(--text-muted)] px-1">
                    Type to search synced Yjs workspace files.
                  </p>
                )}
                {searchQuery.trim() && searchResults.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] px-1">No matches found.</p>
                )}
                {searchResults.map((hit, i) => (
                  <button
                    key={`${hit.file}-${hit.line}-${i}`}
                    type="button"
                    onClick={() => onJumpToMatch?.(hit.file, hit.line, hit.column)}
                    className="w-full text-left rounded-lg bg-[var(--bg-panel)] border border-[var(--border-color)] hover:border-[var(--border-strong)] p-2 space-y-0.5"
                  >
                    <p className="text-[11px] font-mono text-[var(--accent-primary)] truncate">
                      {hit.file}:{hit.line}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
                      {hit.snippet}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "extensions" && (
            <div className="p-3 space-y-3">
              <h2 className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent-primary)] font-semibold px-1">
                Execution Runtimes
              </h2>
              <div className="space-y-2">
                {(languageInfo?.languages || []).map((lang) => (
                  <div
                    key={lang.id}
                    className="rounded-xl bg-[var(--bg-panel)] border border-[var(--border-color)] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {lang.label}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${
                          lang.available ? "status-success" : "status-warning"
                        }`}
                      >
                        {lang.available ? "Live" : "Offline"}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] font-mono">
                      {lang.runtime} · {lang.memory}
                    </p>
                  </div>
                ))}
                {!(languageInfo?.languages?.length) && (
                  <p className="text-xs text-[var(--text-muted)] px-1">
                    Checking /api/execute/languages...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}

export default Sidebar
