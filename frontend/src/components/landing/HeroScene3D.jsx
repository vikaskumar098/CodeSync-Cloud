import { lazy, Suspense } from "react"
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion"
import {
  CheckCircle2,
  Code2,
  Files,
  GitBranch,
  Search,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react"
import LavenderSculptureFallback from "../three/LavenderSculptureFallback"

const LavenderSculpture = lazy(() => import("../three/LavenderSculpture"))

const RUNTIME_BARS = [
  { label: "JS", h: "58%", opacity: "0.7" },
  { label: "TS", h: "42%", opacity: "0.5" },
  { label: "PY", h: "82%", opacity: "0.95" },
  { label: "JV", h: "64%", opacity: "0.78" },
  { label: "C", h: "90%", opacity: "1" },
  { label: "C++", h: "74%", opacity: "0.86" },
  { label: "GO", h: "68%", opacity: "0.74" },
]

function HeroScene3D({ serverStatus }) {
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)

  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 20 })
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 20 })

  const rotateY = useTransform(smoothX, [-1, 1], [-19, -7])
  const rotateX = useTransform(smoothY, [-1, 1], [15, 6])

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointerX.set(((e.clientX - rect.left) / rect.width) * 2 - 1)
    pointerY.set(((e.clientY - rect.top) / rect.height) * 2 - 1)
  }

  const handleLeave = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  const dockerReady = Boolean(serverStatus?.dockerAvailable)
  const activeRooms = typeof serverStatus?.activeRooms === "number" ? serverStatus.activeRooms : 0

  return (
    <div
      className="relative w-full py-6 lg:py-8 lg-stage"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {/* Soft ambient lavender light bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 right-0 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[radial-gradient(circle,rgba(96,65,216,0.2)_0%,rgba(220,217,250,0.5)_42%,transparent_72%)] blur-3xl"
      />

      {/* Lazy-loaded 3D Purple Metallic Abstract Sculpture */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute -top-14 -right-6 w-52 h-52 lg:w-64 lg:h-64 z-0"
      >
        <Suspense fallback={<LavenderSculptureFallback className="w-full h-full" />}>
          <LavenderSculpture className="w-full h-full" />
        </Suspense>
      </div>

      {/* DESKTOP: True 3D Layered Perspective Stage */}
      <div className="hidden lg:block relative z-10">
        <motion.div
          style={{ rotateX, rotateY, rotateZ: 1.5 }}
          className="relative w-full max-w-[600px] ml-auto lg-preserve-3d"
        >
          {/* Curved floating side-rail lip (inspired by Reference 1 depth) */}
          <div
            className="hidden xl:flex absolute -left-11 top-10 bottom-10 w-12 rounded-l-[24px] lg-glass-soft flex-col items-center py-5 gap-4"
            style={{ transform: "translateZ(-6px)" }}
          >
            <div className="w-7 h-7 rounded-lg bg-[#6041D8] text-white flex items-center justify-center shadow-md">
              <Code2 size={14} />
            </div>
            {[Files, Users, Terminal, GitBranch, Sparkles].map((Icon, i) => (
              <div
                key={i}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#777991] hover:text-[#6041D8]"
              >
                <Icon size={14} />
              </div>
            ))}
          </div>

          {/* BASE PLANE: Large Floating Glass Workspace */}
          <div className="lg-glass rounded-[30px] p-6 space-y-5 relative">
            {/* Plane Header */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-display font-bold text-lg text-[#17172B] leading-none">
                  CodeSync Studio
                </p>
                <p className="text-[11px] text-[#777991] mt-1">
                  Real-time CRDT workspace preview
                </p>
              </div>
              <div className="lg-neu-inset rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[11px] text-[#777991]">
                <Search size={12} className="text-[#6041D8]" />
                <span>Filter files...</span>
              </div>
            </div>

            {/* Subtle top glass tiles */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Protocol", val: "Yjs", sub: "y-websocket" },
                { label: "Active Rooms", val: String(activeRooms), sub: "Live server" },
                { label: "Runtimes", val: "7", sub: dockerReady ? "Docker ready" : "Sandbox images" },
              ].map((tile) => (
                <div key={tile.label} className="lg-neu rounded-2xl p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-[#777991]">
                    {tile.label}
                  </p>
                  <p className="font-display font-bold text-xl text-[#17172B] mt-1">
                    {tile.val}
                  </p>
                  <p className="text-[10px] text-[#6041D8] mt-0.5">{tile.sub}</p>
                </div>
              ))}
            </div>

            {/* Bottom half: subtle runtime bars */}
            <div className="pt-2 flex items-end justify-between gap-4">
              <div className="flex-1 h-28 rounded-2xl bg-white/45 border border-white/80 p-4 flex items-end justify-between gap-2.5">
                {RUNTIME_BARS.map((bar) => (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full max-w-[18px] rounded-full bg-gradient-to-t from-[#4022A5] to-[#8C74F2]"
                      style={{ height: bar.h, opacity: bar.opacity }}
                    />
                    <span className="text-[9px] font-medium text-[#777991]">{bar.label}</span>
                  </div>
                ))}
              </div>
              <div className="w-36 shrink-0" />
            </div>
          </div>

          {/* FLOATING DEEP PURPLE FOCUS CARD (pops farthest forward!) */}
          <div
            className="lg-glass-purple lg-float-deep absolute -left-8 top-[128px] w-[212px] rounded-[26px] p-5 space-y-4"
            style={{ transform: "translateZ(88px)" }}
          >
            <div className="flex items-center justify-between text-[11px] text-white/80">
              <span>Isolated Sandbox</span>
              <span className="w-2 h-2 rounded-full bg-[#B8F2D6]" />
            </div>
            {/* Pearlescent ring gauge */}
            <div className="flex items-center justify-center py-1">
              <div className="relative w-24 h-24 rounded-full flex items-center justify-center bg-white/10 border border-white/25">
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.22)" strokeWidth="8" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#FFFFFF"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="251.2"
                    strokeDashoffset={dockerReady ? "0" : "62"}
                    fill="none"
                  />
                </svg>
                <div className="text-center">
                  <p className="font-display font-bold text-xl leading-none">
                    {dockerReady ? "7/7" : "7"}
                  </p>
                  <p className="text-[9px] text-white/75 mt-1">
                    {dockerReady ? "Online" : "Languages"}
                  </p>
                </div>
              </div>
            </div>
            <div className="text-[11px] text-white/85 flex items-center justify-between pt-2 border-t border-white/20">
              <span>Non-root UID</span>
              <span className="font-mono font-semibold">65534</span>
            </div>
          </div>

          {/* FLOATING CODE EDITOR PREVIEW CARD */}
          <div
            className="lg-glass lg-float-slow absolute right-4 -bottom-9 w-[288px] rounded-[24px] p-4 space-y-2.5"
            style={{ transform: "translateZ(56px)" }}
          >
            <div className="flex items-center justify-between text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#6041D8]" />
                <span className="w-2 h-2 rounded-full bg-[#A896F2]" />
                <span className="w-2 h-2 rounded-full bg-[#DCD9FA]" />
                <span className="ml-1.5 font-mono text-[#17172B] font-semibold">collab.js</span>
              </div>
              <span className="text-[#6041D8] font-medium">Monaco</span>
            </div>
            <pre className="font-mono text-[10.5px] leading-[1.6] text-[#17172B]/90 overflow-hidden">
              <span className="text-[#6041D8]">const</span> doc = <span className="text-[#4022A5]">new</span> Y.Doc();{"\n"}
              <span className="text-[#6041D8]">const</span> files = doc.getMap(<span className="text-[#7B61D8]">&quot;files&quot;</span>);{"\n"}
              files.<span className="text-[#4022A5]">set</span>(<span className="text-[#7B61D8]">&quot;app.py&quot;</span>, <span className="text-[#7B61D8]">&quot;print(&apos;Hi&apos;)&quot;</span>);
            </pre>
          </div>

          {/* MINI COLLABORATION CARD (upper right) */}
          <div
            className="lg-glass lg-float-alt absolute -top-7 right-6 rounded-[20px] px-4 py-3 flex items-center gap-3"
            style={{ transform: "translateZ(42px)" }}
          >
            <div className="flex -space-x-2">
              {[
                { label: "V", bg: "#6041D8" },
                { label: "A", bg: "#4022A5" },
                { label: "R", bg: "#8C78E8" },
              ].map((av) => (
                <span
                  key={av.label}
                  className="w-7 h-7 rounded-full border-2 border-white text-white text-[10px] font-bold flex items-center justify-center shadow-sm"
                  style={{ background: av.bg }}
                >
                  {av.label}
                </span>
              ))}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#17172B] leading-tight">
                Room Presence
              </p>
              <p className="text-[10px] text-[#777991] inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#38A169]" />
                Yjs Awareness
              </p>
            </div>
          </div>

          {/* FLOATING TERMINAL WINDOW (lower left) */}
          <div
            className="lg-glass lg-float-alt absolute -bottom-11 left-16 w-[210px] rounded-[20px] p-3.5"
            style={{ transform: "translateZ(48px)" }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#4022A5] mb-1.5">
              <Terminal size={11} />
              <span>Output</span>
            </div>
            <p className="font-mono text-[10px] text-[#17172B] flex items-center gap-1.5">
              <CheckCircle2 size={11} className="text-[#38A169] shrink-0" />
              <span>Hello CodeSync</span>
            </p>
            <p className="font-mono text-[9.5px] text-[#777991] mt-0.5">
              {dockerReady ? "exit 0 · --network none" : "docker sandbox ready"}
            </p>
          </div>
        </motion.div>
      </div>

      {/* TABLET & MOBILE: Clean Stacked Layered Cards (no aggressive 3D clipping) */}
      <div className="lg:hidden relative z-10 grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
        <div className="lg-glass-purple rounded-[24px] p-5 space-y-3 sm:col-span-2 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.12em] text-white/75">
              Isolated Execution
            </p>
            <p className="font-display font-bold text-2xl">
              {dockerReady ? "7/7 Sandboxes Ready" : "7 Languages Supported"}
            </p>
            <p className="text-xs text-white/80">
              Non-root · Read-only FS · Zero network
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Terminal size={24} />
          </div>
        </div>

        <div className="lg-glass rounded-[22px] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#17172B]">
            <span>collab.js</span>
            <span className="text-[#6041D8]">Monaco</span>
          </div>
          <pre className="font-mono text-[11px] text-[#17172B]/85 leading-relaxed">
            <span className="text-[#6041D8]">const</span> doc = <span className="text-[#4022A5]">new</span> Y.Doc();{"\n"}
            <span className="text-[#6041D8]">console</span>.log(<span className="text-[#7B61D8]">&quot;CodeSync&quot;</span>);
          </pre>
        </div>

        <div className="lg-neu rounded-[22px] p-4 flex flex-col justify-between gap-3">
          <p className="text-xs font-semibold text-[#17172B]">Live Server Telemetry</p>
          <div className="flex items-center justify-between text-xs text-[#777991]">
            <span>Active Rooms</span>
            <span className="font-display font-bold text-lg text-[#6041D8]">{activeRooms}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#777991]">
            <span className="w-2 h-2 rounded-full bg-[#38A169]" />
            <span>y-websocket CRDT</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HeroScene3D
