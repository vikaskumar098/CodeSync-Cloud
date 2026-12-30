import { useEffect, useMemo, useState } from "react"
import { FileCode2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { validateFilename } from "../utils/helpers"
import { createFileAtomic, deleteFileAtomic, renameFileAtomic } from "../utils/yjs"

function FileExplorer({ session, activeFile, onSelectFile }) {
  const [files, setFiles] = useState([])
  const [filter, setFilter] = useState("")

  useEffect(() => {
    const updateFiles = () => {
      const allFiles = Array.from(session.yFiles.keys()).sort((a, b) => a.localeCompare(b))
      setFiles(allFiles)
      if (allFiles.length > 0 && !session.yFiles.has(activeFile)) {
        onSelectFile(allFiles[0])
      }
    }

    updateFiles()
    session.yFiles.observe(updateFiles)
    return () => session.yFiles.unobserve(updateFiles)
  }, [session, activeFile, onSelectFile])

  const visibleFiles = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return files
    return files.filter((f) => f.toLowerCase().includes(q))
  }, [files, filter])

  const handleAddFile = () => {
    const rawName = window.prompt("Enter file name (e.g., utils.js)")
    if (rawName === null) return

    const result = validateFilename(rawName, Array.from(session.yFiles.keys()))
    if (!result.valid) {
      window.alert(result.error)
      return
    }

    createFileAtomic(session, result.value, "// New File\n")
    onSelectFile(result.value)
  }

  const handleDeleteFile = (fileName) => {
    if (session.yFiles.size <= 1) {
      window.alert("At least one file is required.")
      return
    }
    if (!window.confirm(`Delete ${fileName}?`)) return

    deleteFileAtomic(session, fileName)
    if (activeFile === fileName) {
      const remaining = Array.from(session.yFiles.keys()).sort((a, b) => a.localeCompare(b))
      if (remaining.length > 0) onSelectFile(remaining[0])
    }
  }

  const handleRenameFile = (oldFileName) => {
    const rawName = window.prompt("Enter new file name", oldFileName)
    if (rawName === null || rawName.trim() === oldFileName) return

    const result = validateFilename(rawName, Array.from(session.yFiles.keys()))
    if (!result.valid) {
      window.alert(result.error)
      return
    }

    renameFileAtomic(session, oldFileName, result.value)
    if (activeFile === oldFileName) {
      onSelectFile(result.value)
    }
  }

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent-primary)] font-semibold">
          Explorer
        </h2>
        <button
          type="button"
          onClick={handleAddFile}
          title="New File"
          aria-label="New File"
          className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="relative">
        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter files..."
          className="w-full rounded-lg cs-input pl-7 pr-2.5 py-1.5 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1">
        {visibleFiles.map((file) => {
          const isActive = activeFile === file
          return (
            <div
              key={file}
              className={`group rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 transition-colors border ${
                isActive
                  ? "bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)] font-medium"
                  : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectFile(file)}
                className="flex items-center gap-2 min-w-0 flex-1 text-left text-xs font-mono"
              >
                <FileCode2
                  size={13}
                  className={isActive ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)]"}
                />
                <span className="truncate">{file}</span>
              </button>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                <button
                  type="button"
                  onClick={() => handleRenameFile(file)}
                  title={`Rename ${file}`}
                  aria-label={`Rename ${file}`}
                  className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent-champagne)]"
                >
                  <Pencil size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFile(file)}
                  title={`Delete ${file}`}
                  aria-label={`Delete ${file}`}
                  className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--status-error)]"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          )
        })}

        {visibleFiles.length === 0 && (
          <p className="text-xs text-[var(--text-muted)] px-2 py-4 text-center">No matching files.</p>
        )}
      </div>
    </div>
  )
}

export default FileExplorer
