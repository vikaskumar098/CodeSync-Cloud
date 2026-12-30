import { useEffect, useRef, useState } from "react"
import Editor from "@monaco-editor/react"
import * as Y from "yjs"
import { ChevronRight, Download, FileCode2, X } from "lucide-react"
import { downloadTextFile, getLanguageFromFilename } from "../utils/helpers"
import { ensureFileText } from "../utils/yjs"
import { attachRemoteCursors } from "../utils/remoteCursors"

export const MONACO_DARK_THEME = "codesync-emerald"
export const MONACO_LIGHT_THEME = "codesync-ivory-light"

function defineCodeSyncThemes(monaco) {
  monaco.editor.defineTheme(MONACO_DARK_THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6D7A8A", fontStyle: "italic" },
      { token: "keyword", foreground: "B392FF" },
      { token: "string", foreground: "56DBA6" },
      { token: "number", foreground: "F5B749" },
      { token: "identifier", foreground: "EDF0F5" },
      { token: "type", foreground: "7CC4FF" },
      { token: "delimiter", foreground: "9BA4B5" },
    ],
    colors: {
      "editor.background": "#0E1117",
      "editor.foreground": "#EDF0F5",
      "editorGutter.background": "#0E1117",
      "editorLineNumber.foreground": "#4B5565",
      "editorLineNumber.activeForeground": "#B392FF",
      "editorCursor.foreground": "#B392FF",
      "editor.selectionBackground": "#2E254D",
      "editor.inactiveSelectionBackground": "#1D2230",
      "editor.lineHighlightBackground": "#151A24",
      "editorIndentGuide.background": "#1E2430",
      "editorIndentGuide.activeBackground": "#3A4458",
      "editorWidget.background": "#131720",
      "editorWidget.border": "#2A3242",
      "editorSuggestWidget.background": "#131720",
      "editorSuggestWidget.border": "#2A3242",
      "editorSuggestWidget.foreground": "#EDF0F5",
      "editorSuggestWidget.selectedBackground": "#262040",
      "editorHoverWidget.background": "#131720",
      "editorHoverWidget.border": "#2A3242",
      "editorHoverWidget.foreground": "#EDF0F5",
      "menu.background": "#131720",
      "menu.foreground": "#EDF0F5",
      "menu.selectionBackground": "#262040",
      "menu.border": "#2A3242",
    },
  })

  monaco.editor.defineTheme(MONACO_LIGHT_THEME, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "", foreground: "252820" },
      { token: "comment", foreground: "7B7F73", fontStyle: "italic" },
      { token: "keyword", foreground: "3B624C", fontStyle: "bold" },
      { token: "keyword.control", foreground: "3B624C", fontStyle: "bold" },
      { token: "string", foreground: "8E6B32" },
      { token: "string.escape", foreground: "B98235" },
      { token: "number", foreground: "9E5536" },
      { token: "constant", foreground: "8C632F" },
      { token: "type", foreground: "456B55" },
      { token: "type.identifier", foreground: "456B55" },
      { token: "class", foreground: "386049" },
      { token: "function", foreground: "2E5641" },
      { token: "identifier", foreground: "252820" },
      { token: "variable", foreground: "252820" },
      { token: "operator", foreground: "5B6153" },
      { token: "delimiter", foreground: "686B61" },
      { token: "tag", foreground: "456B55" },
      { token: "attribute.name", foreground: "77947B" },
      { token: "attribute.value", foreground: "8E6B32" },
    ],
    colors: {
      "editor.background": "#FFFEFA",
      "editor.foreground": "#252820",
      "editorGutter.background": "#FFFEFA",
      "editorLineNumber.foreground": "#92948A",
      "editorLineNumber.activeForeground": "#456B55",
      "editorCursor.foreground": "#456B55",
      "editor.selectionBackground": "#DCE8DC",
      "editor.inactiveSelectionBackground": "#E9E7DE",
      "editor.lineHighlightBackground": "#F1EFE8",
      "editor.lineHighlightBorder": "#E9E7DE",
      "editor.wordHighlightBackground": "#DCE8DC88",
      "editor.wordHighlightStrongBackground": "#C5A97844",
      "editor.findMatchBackground": "#C5A97866",
      "editor.findMatchHighlightBackground": "#C5A97833",
      "editor.findMatchBorder": "#B98235",
      "editorBracketMatch.background": "#DCE8DC",
      "editorBracketMatch.border": "#77947B",
      "editorIndentGuide.background": "#E6E4DA",
      "editorIndentGuide.activeBackground": "#77947B",
      "editorWhitespace.foreground": "#DEDCD2",
      "editorRuler.foreground": "#E6E4DA",
      "editorError.foreground": "#C45151",
      "editorWarning.foreground": "#B98235",
      "editorInfo.foreground": "#456B55",
      "editorOverviewRuler.border": "#DEDCD2",
      "editorWidget.background": "#FFFFFF",
      "editorWidget.foreground": "#252820",
      "editorWidget.border": "#DEDCD2",
      "editorWidget.resizeBorder": "#C5A978",
      "editorSuggestWidget.background": "#FFFFFF",
      "editorSuggestWidget.foreground": "#252820",
      "editorSuggestWidget.border": "#DEDCD2",
      "editorSuggestWidget.selectedBackground": "#DCE8DC",
      "editorSuggestWidget.selectedForeground": "#252820",
      "editorSuggestWidget.highlightForeground": "#456B55",
      "editorHoverWidget.background": "#FFFFFF",
      "editorHoverWidget.foreground": "#252820",
      "editorHoverWidget.border": "#DEDCD2",
      "editorMarkerNavigation.background": "#FFFFFF",
      "editorMarkerNavigationError.background": "#C45151",
      "editorMarkerNavigationWarning.background": "#B98235",
      "menu.background": "#FFFFFF",
      "menu.foreground": "#252820",
      "menu.selectionBackground": "#DCE8DC",
      "menu.selectionForeground": "#252820",
      "menu.separatorBackground": "#DEDCD2",
      "menu.border": "#DEDCD2",
      "input.background": "#F7F5EF",
      "input.foreground": "#252820",
      "input.border": "#DEDCD2",
      "input.placeholderForeground": "#92948A",
      "focusBorder": "#456B55",
      "dropdown.background": "#FFFFFF",
      "dropdown.foreground": "#252820",
      "dropdown.border": "#DEDCD2",
      "minimap.background": "#F7F5EF",
      "minimapSlider.background": "#92948A30",
      "minimapSlider.hoverBackground": "#686B6148",
      "scrollbarSlider.background": "#92948A38",
      "scrollbarSlider.hoverBackground": "#686B6155",
      "scrollbarSlider.activeBackground": "#456B5570",
      "badge.background": "#456B55",
      "badge.foreground": "#FFFFFF",
      "widget.shadow": "#25282014",
    },
  })
}

function EditorPanel({
  session,
  editorRef,
  activeFile,
  openTabs,
  onSelectTab,
  onCloseTab,
  editorPrefs,
  localUserId,
  onActiveCodeChange,
  onCursorChange,
  followTarget,
}) {
  const [mountSeq, setMountSeq] = useState(0)
  const monacoRef = useRef(null)
  const applyingRemoteRef = useRef(false)
  const language = getLanguageFromFilename(activeFile)
  const monacoTheme = editorPrefs.theme === "light" ? MONACO_LIGHT_THEME : MONACO_DARK_THEME

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoTheme)
    }
  }, [monacoTheme])

  // Bind character-level Y.Text CRDT + named remote cursors cleanly to Monaco
  useEffect(() => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    if (!editor || !monaco || !session) return

    const model = editor.getModel()
    if (!model) return

    const yText = ensureFileText(session, activeFile)

    // Initialize Monaco model from shared Y.Text without echoing back
    applyingRemoteRef.current = true
    const initial = yText.toString()
    if (model.getValue() !== initial) {
      model.setValue(initial)
    }
    onActiveCodeChange?.(initial)
    applyingRemoteRef.current = false

    // Apply incremental remote CRDT deltas into Monaco (preserves local caret)
    const yTextObserver = (event) => {
      if (event.transaction.origin === "monaco-local") return
      const edits = []
      let index = 0
      for (const delta of event.changes.delta) {
        if (delta.retain !== undefined) {
          index += delta.retain
        } else if (delta.insert !== undefined) {
          const pos = model.getPositionAt(index)
          edits.push({
            range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
            text: typeof delta.insert === "string" ? delta.insert : "",
            forceMoveMarkers: false,
          })
          index += typeof delta.insert === "string" ? delta.insert.length : 1
        } else if (delta.delete !== undefined) {
          const start = model.getPositionAt(index)
          const end = model.getPositionAt(index + delta.delete)
          edits.push({
            range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column),
            text: "",
          })
        }
      }
      if (edits.length > 0) {
        applyingRemoteRef.current = true
        model.applyEdits(edits)
        applyingRemoteRef.current = false
        onActiveCodeChange?.(model.getValue())
      }
    }

    yText.observe(yTextObserver)

    // Forward incremental local Monaco edits to Y.Text
    const changeSub = model.onDidChangeContent((event) => {
      if (applyingRemoteRef.current) return
      const sorted = [...event.changes].sort((a, b) => b.rangeOffset - a.rangeOffset)
      session.ydoc.transact(() => {
        for (const ch of sorted) {
          if (ch.rangeLength > 0) {
            yText.delete(ch.rangeOffset, ch.rangeLength)
          }
          if (ch.text) {
            yText.insert(ch.rangeOffset, ch.text)
          }
        }
      }, "monaco-local")
      onActiveCodeChange?.(model.getValue())
    })

    // Broadcast local relative cursor & selection via Yjs Awareness
    const broadcastCursor = () => {
      const sel = editor.getSelection()
      if (!sel) return
      const startPos = { lineNumber: sel.selectionStartLineNumber, column: sel.selectionStartColumn }
      const endPos = { lineNumber: sel.positionLineNumber, column: sel.positionColumn }
      const anchorOffset = model.getOffsetAt(startPos)
      const headOffset = model.getOffsetAt(endPos)
      const anchor = Y.relativePositionToJSON(
        Y.createRelativePositionFromTypeIndex(yText, anchorOffset)
      )
      const head = Y.relativePositionToJSON(
        Y.createRelativePositionFromTypeIndex(yText, headOffset)
      )
      session.provider.awareness.setLocalStateField("cursor", {
        file: activeFile,
        anchor,
        head,
      })
      onCursorChange?.({ line: sel.positionLineNumber, column: sel.positionColumn })
    }

    const selSub = editor.onDidChangeCursorSelection(broadcastCursor)
    broadcastCursor()

    // Attach remote named cursors + selections + overview ruler ticks
    const detachCursors = attachRemoteCursors({
      editor,
      monaco,
      session,
      activeFile,
      yText,
      localUserId,
    })

    return () => {
      detachCursors()
      selSub.dispose()
      changeSub.dispose()
      yText.unobserve(yTextObserver)
    }
  }, [session, activeFile, localUserId, mountSeq, editorRef, onActiveCodeChange, onCursorChange])

  // Follow collaborator jump support
  useEffect(() => {
    if (!followTarget?.userId || !editorRef.current || !session) return
    const model = editorRef.current.getModel()
    if (!model) return
    const yText = ensureFileText(session, activeFile)

    let targetHead = null
    session.provider.awareness.getStates().forEach((state) => {
      if (state?.user?.userId === followTarget.userId && state?.cursor?.file === activeFile) {
        try {
          targetHead = Y.createAbsolutePositionFromRelativePosition(
            Y.createRelativePositionFromJSON(state.cursor.head),
            session.ydoc
          )
        } catch {
          targetHead = null
        }
      }
    })
    if (targetHead && targetHead.type === yText) {
      const pos = model.getPositionAt(Math.min(model.getValueLength(), targetHead.index))
      editorRef.current.revealPositionInCenter(pos)
    }
  }, [followTarget, activeFile, session, editorRef])

  const handleMount = (editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco
    monaco.editor.setTheme(monacoTheme)
    setMountSeq((n) => n + 1)
  }

  return (
    <section className="flex-1 flex flex-col bg-[var(--bg-editor)] min-h-0">
      {/* MULTI-TAB BAR */}
      <div className="h-10 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center justify-between px-2 shrink-0 gap-2">
        <div className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 h-full">
          {openTabs.map((tab) => {
            const isActive = tab === activeFile
            return (
              <div
                key={tab}
                className={`group flex items-center gap-2 px-3 h-full text-xs font-mono border-b-2 border-r border-r-[var(--border-subtle)] transition-colors shrink-0 ${
                  isActive
                    ? "bg-[var(--bg-editor)] text-[var(--text-primary)] border-b-[var(--accent-champagne)] font-medium"
                    : "text-[var(--text-secondary)] border-b-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <button type="button" onClick={() => onSelectTab(tab)} className="truncate max-w-[150px]">
                  {tab}
                </button>
                {openTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onCloseTab(tab)}
                    aria-label={`Close ${tab}`}
                    className="opacity-60 hover:opacity-100 hover:text-[var(--accent-primary)] rounded p-0.5"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5 px-2 shrink-0">
          <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] hidden sm:inline">
            {language}
          </span>
          <button
            type="button"
            onClick={() => downloadTextFile(activeFile, editorRef.current?.getValue() || "")}
            title={`Download ${activeFile}`}
            aria-label={`Download ${activeFile}`}
            className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Download size={14} />
          </button>
        </div>
      </div>

      {/* BREADCRUMB NAVIGATION */}
      <div className="h-7 px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-editor)] flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono shrink-0 overflow-hidden">
        <span className="truncate">{session?.roomId || "workspace"}</span>
        <ChevronRight size={12} className="shrink-0 opacity-60" />
        <FileCode2 size={12} className="shrink-0 text-[var(--accent-primary)]" />
        <span className="text-[var(--text-primary)] truncate">{activeFile}</span>
        <ChevronRight size={12} className="shrink-0 opacity-60 hidden sm:inline" />
        <span className="uppercase text-[10px] tracking-[0.1em] text-[var(--accent-secondary)] hidden sm:inline">
          {language}
        </span>
      </div>

      {/* MONACO EDITOR */}
      <div className="flex-1 overflow-hidden min-h-0 bg-[var(--bg-editor)]">
        <Editor
          key={activeFile}
          height="100%"
          language={language}
          defaultValue=""
          theme={monacoTheme}
          beforeMount={defineCodeSyncThemes}
          onMount={handleMount}
          options={{
            fontSize: editorPrefs.fontSize,
            wordWrap: editorPrefs.wordWrap ? "on" : "off",
            minimap: { enabled: editorPrefs.minimap },
            lineNumbers: editorPrefs.lineNumbers ? "on" : "off",
            smoothScrolling: true,
            cursorSmoothCaretAnimation: "on",
            automaticLayout: true,
            padding: { top: 20 },
            fontLigatures: true,
            fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
            cursorBlinking: "smooth",
            renderLineHighlight: "all",
            bracketPairColorization: { enabled: true },
            roundedSelection: true,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
        />
      </div>
    </section>
  )
}

export default EditorPanel
