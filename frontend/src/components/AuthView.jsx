import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, ArrowRight, ShieldAlert, Sparkles } from "lucide-react"
import BrandMark from "./BrandMark"
import { sanitizeUsername, validateRoomId } from "../utils/helpers"

function AuthView({ mode = "login", onNavigate, onEnterSession, defaultRoomId, serverStatus }) {
  const isRegister = mode === "register"
  const [name, setName] = useState("")
  const [roomInput, setRoomInput] = useState(defaultRoomId || "monaco-demo")
  const [error, setError] = useState("")

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanName = sanitizeUsername(name)
    if (!cleanName) {
      setError("Please enter your display name to join a workspace session.")
      return
    }
    const roomCheck = validateRoomId(roomInput)
    if (!roomCheck.valid) {
      setError(roomCheck.error)
      return
    }
    setError("")
    onEnterSession(cleanName, roomCheck.value)
  }

  return (
    <div className="min-h-screen bg-app-atmosphere flex flex-col px-6 py-8">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <button type="button" onClick={() => onNavigate("/")} aria-label="Back to Landing">
          <BrandMark size={30} />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1.5"
        >
          <ArrowLeft size={15} />
          <span>Back to Landing</span>
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-lg cs-card rounded-[2rem] p-8 sm:p-10 space-y-7"
        >
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border status-warning text-[11px] uppercase tracking-[0.14em]">
              <Sparkles size={12} />
              <span>{isRegister ? "Workspace Onboarding" : "Enter Studio"}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              {isRegister ? "Create Your Session" : "Sign In to CodeSync"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Join a live Yjs collaborative workspace immediately using your display name
              and room ID.
            </p>
          </div>

          <div className="rounded-2xl border status-warning p-4 flex items-start gap-3 text-xs">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">
                Auth Status: {serverStatus?.authMode || "private-workspace-password"}
              </p>
              <p className="leading-relaxed text-[var(--text-secondary)]">
                Every workspace is private and requires a server-verified password (scrypt + HMAC
                room tokens). Set your display name here, then create or unlock a private room.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="cs-display-name"
                className="block text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium"
              >
                Display Name
              </label>
              <input
                id="cs-display-name"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Vikas Kumar"
                className="w-full rounded-2xl cs-input px-4 py-3.5 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="cs-room-id"
                className="block text-xs uppercase tracking-[0.12em] text-[var(--accent-primary)] font-medium"
              >
                Target Room ID
              </label>
              <input
                id="cs-room-id"
                type="text"
                maxLength={64}
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="monaco-demo"
                className="w-full rounded-2xl cs-input px-4 py-3.5 text-sm font-mono"
              />
            </div>

            {error && <p className="text-xs text-[var(--status-error)]">{error}</p>}

            <button
              type="submit"
              className="btn-champagne w-full py-3.5 rounded-full text-sm inline-flex items-center justify-center gap-2"
            >
              <span>{isRegister ? "Start Collaborating" : "Launch Workspace"}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="text-center text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">
            {isRegister ? (
              <>
                Already have a session?{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("/login")}
                  className="text-[var(--accent-primary)] font-medium hover:underline"
                >
                  Sign In
                </button>
              </>
            ) : (
              <>
                New to CodeSync?{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("/register")}
                  className="text-[var(--accent-primary)] font-medium hover:underline"
                >
                  Create Session
                </button>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default AuthView
