export function LavenderSculptureFallback({ className = "" }) {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 320" className="w-full h-full drop-shadow-[0_24px_45px_rgba(64,34,165,0.28)]" fill="none">
        <defs>
          <linearGradient id="lvPurple" x1="40" y1="30" x2="280" y2="290" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A996F5" />
            <stop offset="45%" stopColor="#6041D8" />
            <stop offset="100%" stopColor="#4022A5" />
          </linearGradient>
          <linearGradient id="lvPearl" x1="80" y1="40" x2="240" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#DCD9FA" />
            <stop offset="100%" stopColor="#9A8CEB" />
          </linearGradient>
        </defs>
        <path
          d="M78 158C92 78 176 58 214 128C252 198 286 154 256 226C226 298 112 284 86 218"
          stroke="url(#lvPurple)"
          strokeWidth="38"
          strokeLinecap="round"
        />
        <ellipse
          cx="164"
          cy="162"
          rx="112"
          ry="44"
          transform="rotate(-28 164 162)"
          stroke="url(#lvPearl)"
          strokeWidth="9"
          opacity="0.9"
        />
        <circle cx="248" cy="84" r="16" fill="url(#lvPearl)" />
        <circle cx="76" cy="242" r="11" fill="url(#lvPurple)" />
      </svg>
    </div>
  )
}

export default LavenderSculptureFallback
