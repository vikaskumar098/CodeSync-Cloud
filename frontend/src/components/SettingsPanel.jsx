import { Moon, Palette, Sliders, Sun, Trash2, Type } from "lucide-react"

function SettingsPanel({
  editorPrefs,
  onUpdatePrefs,
  onClearChat,
  showDangerZone = false,
}) {
  const { theme, fontSize, wordWrap, minimap, lineNumbers } = editorPrefs

  return (
    <div className="h-full overflow-auto p-6 space-y-5 max-w-3xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Project Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Switch between Emerald Dark and Ivory Light and configure Monaco editor preferences.
        </p>
      </div>

      {/* THEME */}
      <div className="cs-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Moon size={18} className="text-[var(--accent-champagne)]" />
          <h2 className="font-display text-[var(--text-primary)] font-semibold text-lg">
            Workspace Theme
          </h2>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onUpdatePrefs({ theme: "vs-dark" })}
            className={
              theme === "vs-dark"
                ? "btn-champagne px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
                : "btn-outline-cs px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
            }
          >
            <Moon size={15} />
            Graphite Dark
          </button>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ theme: "light" })}
            className={
              theme === "light"
                ? "btn-champagne px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
                : "btn-outline-cs px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
            }
          >
            <Sun size={15} />
            Ivory Light
          </button>
        </div>
      </div>

      {/* FONT SIZE */}
      <div className="cs-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Type size={18} className="text-[var(--accent-champagne)]" />
          <h2 className="font-display text-[var(--text-primary)] font-semibold text-lg">
            Editor Font Size
          </h2>
        </div>

        <div className="flex gap-2.5 flex-wrap">
          {[12, 14, 15, 16, 18, 20, 22].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onUpdatePrefs({ fontSize: size })}
              className={
                fontSize === size
                  ? "btn-champagne px-4 py-2 rounded-xl text-sm font-semibold"
                  : "cs-panel px-4 py-2 rounded-xl text-sm hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]"
              }
            >
              {size}px
            </button>
          ))}
        </div>
      </div>

      {/* EDITOR OPTIONS */}
      <div className="cs-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders size={18} className="text-[var(--accent-primary)]" />
          <h2 className="font-display text-[var(--text-primary)] font-semibold text-lg">
            Editor Preferences
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { key: "wordWrap", label: "Word Wrap", value: wordWrap },
            { key: "minimap", label: "Minimap", value: minimap },
            { key: "lineNumbers", label: "Line Numbers", value: lineNumbers },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onUpdatePrefs({ [item.key]: !item.value })}
              className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                item.value
                  ? "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)]"
                  : "bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--accent-primary)] font-medium">
                {item.label}
              </p>
              <p className="text-sm font-medium mt-1">
                {item.value ? "Enabled" : "Disabled"}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* THEME SYSTEM INFO */}
      <div className="cs-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Palette size={18} className="text-[var(--accent-champagne)]" />
          <h2 className="font-display text-[var(--text-primary)] font-semibold text-lg">
            Brand Theme System
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Available themes:{" "}
          <strong className="text-[var(--accent-primary)]">Emerald Dark</strong>{" "}
          (<span className="font-mono">#06110F · #063B32 · #DBC39A · #A7DCC5</span>) and{" "}
          <strong className="text-[var(--accent-primary)]">Ivory Light</strong>{" "}
          (<span className="font-mono">#F7F5EF · #FFFEFA · #456B55 · #C5A978</span>).
          Monaco Editor uses dedicated <code className="font-mono">codesync-emerald</code> and{" "}
          <code className="font-mono">codesync-ivory-light</code> themes synchronized immediately.
        </p>
      </div>

      {/* DANGER ZONE */}
      {showDangerZone && onClearChat && (
        <div className="rounded-2xl border status-error p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trash2 size={18} className="text-[var(--status-error)]" />
            <h2 className="font-display text-[var(--status-error)] font-semibold text-lg">
              Danger Zone
            </h2>
          </div>
          <button
            type="button"
            onClick={onClearChat}
            className="bg-[#C45151] hover:bg-[#a94242] text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            Clear Room Team Chat
          </button>
        </div>
      )}
    </div>
  )
}

export default SettingsPanel
