import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  Check,
  Cpu,
  ExternalLink,
  Files,
  GitBranch,
  Keyboard,
  Layers,
  Lock,
  MessageSquare,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react"
import "../styles/landing.css"
import LandingNavbar, { LandingBrandMark } from "./LandingNavbar"
import LandingJoinModal from "./LandingJoinModal"
import HeroScene3D from "./landing/HeroScene3D"

gsap.registerPlugin(ScrollTrigger)

const RUNTIME_SPECS = [
  { id: "javascript", label: "JavaScript", runtime: "Node.js 20", mem: "256 MiB", pids: "64", timeout: "8s", compiled: false },
  { id: "typescript", label: "TypeScript", runtime: "TypeScript 5.7 + Node 20", mem: "384 MiB", pids: "64", timeout: "12s", compiled: true },
  { id: "python", label: "Python", runtime: "Python 3.12", mem: "256 MiB", pids: "64", timeout: "8s", compiled: false },
  { id: "java", label: "Java", runtime: "OpenJDK 21 (-Xmx128m)", mem: "384 MiB", pids: "128", timeout: "15s", compiled: true },
  { id: "c", label: "C", runtime: "GCC (Alpine musl)", mem: "256 MiB", pids: "64", timeout: "10s", compiled: true },
  { id: "cpp", label: "C++", runtime: "G++ 17 (Alpine musl)", mem: "256 MiB", pids: "64", timeout: "10s", compiled: true },
  { id: "go", label: "Go", runtime: "Go 1.22 (pre-warmed cache)", mem: "384 MiB", pids: "128", timeout: "15s", compiled: true },
]

const DOCS_LINKS = [
  { title: "Technical Audit Report", file: "CODE_SYNC_CLOUD_TECHNICAL_AUDIT_REPORT.md", desc: "Baseline architecture, testing matrix, and CVE audit." },
  { title: "Code Execution Architecture", file: "CODE_EXECUTION_ARCHITECTURE.md", desc: "Two-service Docker sandbox limits & 38/38 live test matrix." },
  { title: "Local Setup Guide", file: "LOCAL_SETUP_GUIDE.md", desc: "Windows setup, scripts, Docker Compose, and troubleshooting." },
  { title: "Security Audit", file: "SECURITY_AUDIT.md", desc: "Hardening checklist and residual advisory tracking." },
  { title: "Feature Roadmap", file: "FEATURE_ROADMAP.md", desc: "25-feature evaluation & 10-phase transformation plan." },
  { title: "Project Architecture", file: "PROJECT_ARCHITECTURE.md", desc: "As-built Yjs diagrams & target AWS production topology." },
]

const DEV_FEATURES = [
  { icon: ShieldCheck, title: "Zero Browser eval()", text: "Collaborative code runs strictly inside ephemeral non-root Docker sandboxes." },
  { icon: Keyboard, title: "Keyboard-First IDE", text: "Ctrl+S sync flash, Ctrl+B explorer toggle, and Ctrl+` output panel." },
  { icon: Palette, title: "Dual Workspace Themes", text: "Switch instantaneously between Emerald Dark and Ivory Light in the IDE." },
  { icon: Layers, title: "Atomic File Operations", text: "Yjs transactions prevent half-renamed files or dropped remote edits." },
  { icon: Cpu, title: "Resource Governance", text: "Hard CPU, memory, swap, PID, file-size, and timeout limits per run." },
  { icon: Zap, title: "Self-Hosted Performance", text: "Bundled Space Grotesk & Inter fonts plus lazy-loaded 3D chunks." },
]

const REPO_BLOB_BASE = "https://github.com/vikaskumar098/CodeSync-Cloud/blob/main/"

function LandingPage({ onNavigate, serverStatus, profile, onJoinedWorkspace }) {
  const rootRef = useRef(null)
  const [collabTab, setCollabTab] = useState("sync")
  const [selectedLang, setSelectedLang] = useState("python")
  const [editorPreviewMode, setEditorPreviewMode] = useState("emerald")
  const [joinModalOpen, setJoinModalOpen] = useState(false)

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    if (prefersReduced || !rootRef.current) return

    const ctx = gsap.context(() => {
      gsap.utils.toArray(".ld-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          }
        )
      })
    }, rootRef)

    return () => ctx.revert()
  }, [])

  const currentRuntime = RUNTIME_SPECS.find((r) => r.id === selectedLang) || RUNTIME_SPECS[2]
  const backendOnline = serverStatus?.service === "CodeSync-Cloud"
  const dockerReady = Boolean(serverStatus?.dockerAvailable)

  return (
    <div ref={rootRef} className="cs-landing lg-soft-grid">
      <LandingNavbar onNavigate={onNavigate} />

      {/* ================================================================
          HERO SECTION
      ================================================================ */}
      <section className="relative pt-10 pb-20 lg:pt-14 lg:pb-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-12 lg:gap-6 items-center">
          {/* LEFT: Editorial Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="lg:col-span-5 space-y-7 relative z-20"
          >
            <div className="inline-flex items-center gap-2 lg-glass rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#4022A5]">
              <Sparkles size={13} className="text-[#6041D8]" />
              <span>Cloud Collaborative IDE</span>
            </div>

            <h1 className="font-display font-bold tracking-[-0.03em] leading-[1.03] text-[2.75rem] sm:text-[3.6rem] xl:text-[4.35rem] text-[#17172B]">
              Code Together.
              <br />
              <span className="bg-gradient-to-r from-[#6041D8] to-[#4022A5] bg-clip-text text-transparent">
                Build Without
              </span>
              <br />
              Limits.
            </h1>

            <p className="text-base sm:text-lg text-[#777991] leading-relaxed max-w-lg">
              Experience a new generation of collaborative cloud development. Write,
              execute and build applications together in one intelligent workspace.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("/dashboard?action=create")}
                className="lg-btn-primary px-7 py-3.5 rounded-full text-sm sm:text-base inline-flex items-center justify-center gap-2 group"
              >
                <span>Launch Workspace</span>
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setJoinModalOpen(true)}
                className="lg-btn-glass px-7 py-3.5 rounded-full text-sm sm:text-base inline-flex items-center justify-center gap-2 group"
              >
                <Lock size={15} className="text-[#6041D8]" />
                <span>Join Workspace</span>
                <ArrowUpRight size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>

            <div>
              <a
                href="#platform"
                onClick={(e) => {
                  e.preventDefault()
                  document.querySelector("#platform")?.scrollIntoView({ behavior: "smooth" })
                }}
                className="text-xs font-semibold text-[#6041D8] hover:text-[#4022A5] hover:underline inline-flex items-center gap-1"
              >
                <span>Explore Platform</span>
                <ArrowRight size={12} className="rotate-90" />
              </a>
            </div>

            {/* Live Server Capability Strip */}
            <div className="pt-3 flex flex-wrap items-center gap-4 text-xs text-[#777991]">
              <span className="lg-neu-inset px-3.5 py-1.5 rounded-full inline-flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendOnline ? "bg-[#38A169]" : "bg-[#6041D8]"
                  }`}
                />
                {backendOnline
                  ? `API Online · ${serverStatus.activeRooms} active room${
                      serverStatus.activeRooms === 1 ? "" : "s"
                    }`
                  : "Realtime Yjs Architecture"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={13} className="text-[#6041D8]" />
                {dockerReady ? "7 Docker Sandboxes Live" : "7 Languages Architected"}
              </span>
            </div>
          </motion.div>

          {/* RIGHT: Layered 3D Floating Glass Workspace + Purple Sculpture */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <HeroScene3D serverStatus={serverStatus} />
          </motion.div>
        </div>
      </section>

      {/* ================================================================
          1. PLATFORM INTRODUCTION
      ================================================================ */}
      <section id="platform" className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="lg-glass rounded-[34px] p-8 sm:p-12 lg:p-14 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
                01 / Platform Introduction
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17172B] leading-[1.08]">
                One Floating Space for Your Whole Stack.
              </h2>
              <p className="text-[#777991] leading-relaxed">
                CodeSync-Cloud separates browser editing, WebSocket CRDT sync, and
                isolated container execution into distinct trust zones—built to stay
                responsive locally and scalable on AWS ECS Fargate.
              </p>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
              {[
                { num: "01", title: "Client IDE", desc: "React 19, Monaco Editor & Yjs binary provider", tag: "Browser" },
                { num: "02", title: "Sync Gateway", desc: "Express 5, ws, Origin checks & idle room eviction", tag: "Port 3000" },
                { num: "03", title: "Sandbox Worker", desc: "Non-root, no-network Docker execution pool", tag: "Port 4000" },
              ].map((node, i) => (
                <div
                  key={node.num}
                  className={`${i === 1 ? "lg-glass-purple" : "lg-neu"} rounded-[26px] p-6 space-y-4 flex flex-col justify-between transition-transform hover:-translate-y-1`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={i === 1 ? "text-white/75 font-mono" : "text-[#6041D8] font-mono"}>
                      {node.num}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                        i === 1 ? "bg-white/18 text-white" : "bg-[#DCD9FA] text-[#4022A5]"
                      }`}
                    >
                      {node.tag}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className={`font-display text-lg font-bold ${i === 1 ? "text-white" : "text-[#17172B]"}`}>
                      {node.title}
                    </h3>
                    <p className={`text-xs leading-relaxed ${i === 1 ? "text-white/80" : "text-[#777991]"}`}>
                      {node.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          2. REAL-TIME COLLABORATION (Interactive Preview Switcher)
      ================================================================ */}
      <section id="features" className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
              02 / Real-Time Collaboration
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17172B] leading-[1.08]">
              Multiplayer Sync Without Conflicts.
            </h2>
            <p className="text-[#777991] leading-relaxed">
              Every collaborator shares the same room URL. Files sync atomically through
              Yjs, presence updates instantly, and team chat stays right beside the code.
            </p>

            {/* Neumorphic inset pill selector */}
            <div className="lg-neu-inset rounded-full p-1.5 inline-flex gap-1">
              {[
                { id: "sync", label: "File Sync", icon: Files },
                { id: "chat", label: "Room Chat", icon: MessageSquare },
                { id: "presence", label: "Presence", icon: Users },
              ].map((t) => {
                const Icon = t.icon
                const active = collabTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCollabTab(t.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                      active
                        ? "bg-white text-[#6041D8] shadow-md"
                        : "text-[#777991] hover:text-[#17172B]"
                    }`}
                  >
                    <Icon size={13} />
                    <span>{t.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="lg-glass rounded-[30px] p-7 sm:p-9 min-h-[260px] flex flex-col justify-between gap-6">
              {collabTab === "sync" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-display font-semibold text-[#17172B]">
                      Atomic Room File Explorer
                    </span>
                    <span className="text-xs px-3 py-1 rounded-full bg-[#DCD9FA] text-[#4022A5] font-medium">
                      Live Today
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 font-mono text-xs">
                    {["index.js", "server.js", "solution.py", "Main.java"].map((file, idx) => (
                      <div
                        key={file}
                        className={`rounded-2xl px-4 py-3 flex items-center justify-between ${
                          idx === 0 ? "lg-glass-purple" : "lg-neu text-[#17172B]"
                        }`}
                      >
                        <span>{file}</span>
                        <span className={`text-[10px] ${idx === 0 ? "text-white/80" : "text-[#6041D8]"}`}>
                          Synced
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {collabTab === "chat" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display font-semibold text-[#17172B]">
                      Built-In Team Chat
                    </span>
                    <span className="text-xs px-3 py-1 rounded-full bg-[#DCD9FA] text-[#4022A5] font-medium">
                      Unread Badge
                    </span>
                  </div>
                  <div className="lg-neu rounded-2xl rounded-bl-sm p-4 max-w-sm">
                    <p className="text-[11px] font-semibold text-[#6041D8]">Collaborator A</p>
                    <p className="text-xs text-[#17172B] mt-1">
                      Just pushed the input parser fix—ready to run tests?
                    </p>
                  </div>
                  <div className="lg-glass-purple rounded-2xl rounded-br-sm p-4 max-w-sm ml-auto">
                    <p className="text-[11px] font-semibold text-white/80">You</p>
                    <p className="text-xs text-white mt-1">
                      Running Python &amp; Go inside isolated sandboxes now!
                    </p>
                  </div>
                </div>
              )}

              {collabTab === "presence" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-semibold text-[#17172B]">
                      Live Yjs Awareness
                    </span>
                    <span className="text-xs text-[#777991]">
                      Server active rooms: <strong className="text-[#6041D8]">{serverStatus?.activeRooms ?? 0}</strong>
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {["Session Owner", "Reviewer", "Pair Partner"].map((role, i) => (
                      <div key={role} className="lg-neu rounded-2xl p-4 flex flex-col gap-2">
                        <span
                          className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ background: ["#6041D8", "#4022A5", "#8B74EA"][i] }}
                        >
                          {role.charAt(0)}
                        </span>
                        <p className="text-xs font-semibold text-[#17172B]">{role}</p>
                        <p className="text-[10px] text-[#38A169]">● Online</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-[#777991]">
                Interactive preview of real workspace features. Open a room to collaborate live.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          3. CLOUD CODE EDITOR
      ================================================================ */}
      <section className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
                03 / Cloud Code Editor
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17172B]">
                Monaco Precision, Crafted for Focus.
              </h2>
            </div>

            <div className="lg-neu-inset rounded-full p-1.5 inline-flex gap-1 self-start">
              <button
                type="button"
                onClick={() => setEditorPreviewMode("emerald")}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  editorPreviewMode === "emerald"
                    ? "bg-white text-[#17172B] shadow-md"
                    : "text-[#777991]"
                }`}
              >
                Emerald Dark
              </button>
              <button
                type="button"
                onClick={() => setEditorPreviewMode("ivory")}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  editorPreviewMode === "ivory"
                    ? "bg-white text-[#17172B] shadow-md"
                    : "text-[#777991]"
                }`}
              >
                Ivory Light
              </button>
            </div>
          </div>

          <div className="lg-glass rounded-[32px] p-5 sm:p-8">
            <div
              className="rounded-[24px] overflow-hidden border transition-colors duration-300"
              style={
                editorPreviewMode === "emerald"
                  ? { background: "#071311", borderColor: "rgba(167,220,197,0.22)", color: "#F5F0E6" }
                  : { background: "#FFFEFA", borderColor: "#DEDCD2", color: "#252820" }
              }
            >
              <div
                className="h-10 px-4 flex items-center justify-between text-xs font-mono border-b"
                style={{
                  borderColor: editorPreviewMode === "emerald" ? "rgba(167,220,197,0.16)" : "#DEDCD2",
                  background: editorPreviewMode === "emerald" ? "#0B1916" : "#EFEDE5",
                }}
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold">index.js</span>
                  <span className="opacity-50">main.py</span>
                  <span className="opacity-50 hidden sm:inline">Main.java</span>
                </div>
                <span className="text-[10px] uppercase tracking-[0.14em] opacity-70">
                  {editorPreviewMode === "emerald" ? "codesync-emerald" : "codesync-ivory-light"}
                </span>
              </div>
              <div className="p-6 sm:p-8 font-mono text-xs sm:text-sm leading-8 overflow-x-auto">
                <div>
                  <span style={{ color: editorPreviewMode === "emerald" ? "#A7DCC5" : "#3B624C" }}>
                    function
                  </span>{" "}
                  executeSandbox(language, code) &#123;
                </div>
                <div className="pl-6">
                  <span style={{ color: editorPreviewMode === "emerald" ? "#A7DCC5" : "#3B624C" }}>
                    return
                  </span>{" "}
                  fetch(
                  <span style={{ color: editorPreviewMode === "emerald" ? "#DBC39A" : "#8E6B32" }}>
                    &quot;/api/execute&quot;
                  </span>
                  , &#123; method:{" "}
                  <span style={{ color: editorPreviewMode === "emerald" ? "#DBC39A" : "#8E6B32" }}>
                    &quot;POST&quot;
                  </span>
                  , body: JSON.stringify(&#123; language, code &#125;) &#125;);
                </div>
                <div>&#125;</div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#777991]">
                Multi-tab bar, breadcrumb navigation, Problems diagnostics jump-to-line, and instant theme switching.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("/room/monaco-demo")}
                className="lg-btn-primary px-5 py-2.5 rounded-full text-xs inline-flex items-center gap-2"
              >
                <span>Open Live IDE</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          4. AI-POWERED DEVELOPMENT & 6. GITHUB INTEGRATION (Asymmetric Split)
      ================================================================ */}
      <section className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-8">
          {/* 4. AI */}
          <div className="lg:col-span-7 lg-glass rounded-[32px] p-8 sm:p-11 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
                  04 / AI-Powered Development
                </p>
                <span className="px-3 py-1 rounded-full bg-[#DCD9FA] text-[#4022A5] text-[10px] font-semibold uppercase tracking-[0.1em]">
                  Phase 6 Planned
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17172B]">
                Intelligent Context, Zero Exposed Keys.
              </h2>
              <p className="text-[#777991] text-sm sm:text-base leading-relaxed">
                Today&apos;s workspace includes an honest context-aware prompt builder
                reading your live file. Backend-proxied AI inference arrives in Phase 6 so
                API keys never touch the browser.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["Explain", "Debug", "Refactor", "Unit Tests"].map((label) => (
                <div key={label} className="lg-neu rounded-2xl p-3.5 text-center space-y-1.5">
                  <Sparkles size={16} className="mx-auto text-[#6041D8]" />
                  <p className="text-xs font-semibold text-[#17172B]">{label}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate("/ai")}
              className="lg-btn-neu px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 self-start"
            >
              <span>Open AI Assistant Panel</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {/* 6. GitHub */}
          <div className="lg:col-span-5 lg-glass-purple rounded-[32px] p-8 sm:p-11 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
                  06 / GitHub Integration
                </p>
                <span className="px-3 py-1 rounded-full bg-white/18 text-white text-[10px] font-semibold uppercase tracking-[0.1em]">
                  Phase 7
                </span>
              </div>
              <h2 className="font-display text-3xl font-bold leading-tight">
                Repos, Branches &amp; Pull Requests.
              </h2>
              <p className="text-white/80 text-sm leading-relaxed">
                Validate repository URLs now and prepare for scoped OAuth import,
                Monaco DiffEditor staging, commits, and pull requests via an isolated Git worker.
              </p>
            </div>

            <div className="rounded-2xl bg-white/12 border border-white/25 p-4 flex items-center gap-3 text-xs">
              <GitBranch size={18} className="shrink-0" />
              <span className="font-mono truncate">main ← feature/cloud-ide</span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("/github")}
              className="bg-white text-[#4022A5] hover:bg-[#F5F4FF] font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 self-start transition-transform hover:-translate-y-0.5"
            >
              <span>Explore GitHub Panel</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================
          5. SECURE CODE EXECUTION (Interactive Real Sandbox Specs)
      ================================================================ */}
      <section className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="lg-glass rounded-[34px] p-8 sm:p-12 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
                  05 / Secure Code Execution
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17172B]">
                  Seven Languages. Hardened Isolation.
                </h2>
                <p className="text-[#777991] text-sm sm:text-base">
                  Every Run executes inside an ephemeral Docker container with{" "}
                  <code className="font-mono text-[#4022A5]">--network none</code>,{" "}
                  <code className="font-mono text-[#4022A5]">--read-only</code>,{" "}
                  <code className="font-mono text-[#4022A5]">--cap-drop ALL</code>, and{" "}
                  non-root <code className="font-mono text-[#4022A5]">UID 65534</code>.
                </p>
              </div>
              <span className="lg-neu px-4 py-2 rounded-full text-xs font-semibold text-[#4022A5] self-start lg:self-auto">
                {dockerReady ? "38/38 Live Matrix Verified" : "Docker Engine Configurable"}
              </span>
            </div>

            {/* Interactive language selector */}
            <div className="flex flex-wrap gap-2">
              {RUNTIME_SPECS.map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => setSelectedLang(rt.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedLang === rt.id
                      ? "lg-btn-primary"
                      : "lg-btn-neu text-[#17172B]"
                  }`}
                >
                  {rt.label}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Toolchain", value: currentRuntime.runtime },
                { label: "Memory Cap", value: currentRuntime.mem },
                { label: "Timeout / PIDs", value: `${currentRuntime.timeout} · ${currentRuntime.pids}` },
                { label: "Mode", value: currentRuntime.compiled ? "Compile + Run" : "Interpreted" },
              ].map((spec) => (
                <div key={spec.label} className="lg-neu rounded-2xl p-5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777991]">
                    {spec.label}
                  </p>
                  <p className="font-display font-bold text-lg text-[#17172B] mt-2">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          7. DEVELOPER FEATURES
      ================================================================ */}
      <section id="developers" className="ld-reveal py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8]">
              07 / Developer Features
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17172B]">
              Engineered for Daily Flow.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DEV_FEATURES.map((feat) => {
              const Icon = feat.icon
              return (
                <div
                  key={feat.title}
                  className="lg-neu rounded-[26px] p-7 space-y-4 transition-transform hover:-translate-y-1"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#DCD9FA] text-[#4022A5] flex items-center justify-center">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#17172B]">{feat.title}</h3>
                  <p className="text-sm text-[#777991] leading-relaxed">{feat.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ================================================================
          DOCUMENTATION INDEX (Functional navbar anchor)
      ================================================================ */}
      <section id="documentation" className="ld-reveal py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6041D8] inline-flex items-center gap-2">
                <BookOpen size={14} />
                <span>Documentation</span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17172B]">
                Architecture, Security &amp; Setup Guides
              </h2>
            </div>
            <a
              href="https://github.com/vikaskumar098/CodeSync-Cloud"
              target="_blank"
              rel="noopener noreferrer"
              className="lg-btn-neu px-5 py-2.5 rounded-full text-xs inline-flex items-center gap-2 self-start"
            >
              <span>View Repository</span>
              <ExternalLink size={13} />
            </a>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DOCS_LINKS.map((doc) => (
              <a
                key={doc.file}
                href={`${REPO_BLOB_BASE}${doc.file}`}
                target="_blank"
                rel="noopener noreferrer"
                className="lg-glass rounded-[22px] p-5 flex flex-col justify-between gap-3 hover:border-[#6041D8]/40 transition-all hover:-translate-y-0.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-semibold text-sm text-[#17172B]">
                      {doc.title}
                    </h3>
                    <ExternalLink size={13} className="text-[#6041D8] shrink-0" />
                  </div>
                  <p className="text-xs text-[#777991] leading-relaxed">{doc.desc}</p>
                </div>
                <span className="font-mono text-[10px] text-[#6041D8] truncate">{doc.file}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          8. FINAL CTA
      ================================================================ */}
      <section className="ld-reveal py-20 lg:py-28">
        <div className="max-w-5xl mx-auto px-6">
          <div className="lg-glass-purple rounded-[38px] p-10 sm:p-16 text-center space-y-7 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-white/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#A896F2]/25 blur-3xl"
            />
            <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] uppercase tracking-[0.16em]">
                <Braces size={13} />
                <span>Start Building Today</span>
              </div>
              <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05]">
                Code Together.
                <br />
                Build Without Limits.
              </h2>
              <p className="text-white/82 text-sm sm:text-base leading-relaxed">
                Launch a live collaborative workspace in seconds, execute across seven
                isolated Docker runtimes, and explore the full Emerald Dark or Ivory Light studio.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("/dashboard?action=create")}
                  className="bg-white text-[#4022A5] hover:bg-[#F5F4FF] font-semibold px-8 py-3.5 rounded-full text-sm sm:text-base inline-flex items-center gap-2 shadow-xl transition-transform hover:-translate-y-0.5"
                >
                  <span>Launch Workspace</span>
                  <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setJoinModalOpen(true)}
                  className="bg-white/15 hover:bg-white/22 border border-white/30 text-white font-semibold px-8 py-3.5 rounded-full text-sm sm:text-base inline-flex items-center gap-2 transition-colors"
                >
                  <span>Join Workspace</span>
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="pb-12 pt-4 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto lg-glass-soft rounded-[24px] px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs text-[#777991]">
          <LandingBrandMark size={24} />
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button type="button" onClick={() => onNavigate("/dashboard")} className="hover:text-[#6041D8]">
              Dashboard
            </button>
            <button type="button" onClick={() => onNavigate("/workspaces")} className="hover:text-[#6041D8]">
              Workspaces
            </button>
            <button type="button" onClick={() => onNavigate("/ai")} className="hover:text-[#6041D8]">
              AI Assistant
            </button>
            <button type="button" onClick={() => onNavigate("/github")} className="hover:text-[#6041D8]">
              GitHub
            </button>
            <button type="button" onClick={() => onNavigate("/settings")} className="hover:text-[#6041D8]">
              Settings
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <Lock size={12} className="text-[#6041D8]" />
            <span>CodeSync-Cloud</span>
          </span>
        </div>
      </footer>
      <LandingJoinModal
        open={joinModalOpen}
        profile={profile}
        onClose={() => setJoinModalOpen(false)}
        onJoined={(payload) => onJoinedWorkspace?.(payload)}
        onCreateNew={() => onNavigate("/dashboard?action=create")}
      />
    </div>
  )
}

export default LandingPage
