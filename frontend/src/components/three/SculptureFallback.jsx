export function SculptureFallback({ className = "" }) {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center min-h-[360px] ${className}`}
      aria-hidden="true"
    >
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[radial-gradient(circle,rgba(6,59,50,0.85)_0%,rgba(219,195,154,0.14)_42%,transparent_70%)] blur-2xl" />
      <svg
        viewBox="0 0 420 420"
        className="relative w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] animate-cs-float drop-shadow-[0_24px_50px_rgba(6,59,50,0.75)]"
        fill="none"
      >
        <defs>
          <linearGradient id="fbEmerald" x1="40" y1="60" x2="360" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A7DCC5" />
            <stop offset="30%" stopColor="#0D6E5C" />
            <stop offset="70%" stopColor="#063B32" />
            <stop offset="100%" stopColor="#0B211D" />
          </linearGradient>
          <linearGradient id="fbGold" x1="60" y1="40" x2="340" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F0E6" />
            <stop offset="40%" stopColor="#DBC39A" />
            <stop offset="100%" stopColor="#6D5631" />
          </linearGradient>
        </defs>
        <path
          d="M90 190C110 85 215 65 260 150C305 235 375 180 340 275C305 370 150 355 110 270C80 205 160 115 245 190"
          stroke="url(#fbEmerald)"
          strokeWidth="54"
          strokeLinecap="round"
        />
        <path
          d="M78 210C120 115 205 88 265 170C315 238 358 178 332 255C298 352 158 342 124 252"
          stroke="url(#fbGold)"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.92"
        />
        <ellipse
          cx="210"
          cy="210"
          rx="168"
          ry="74"
          transform="rotate(-24 210 210)"
          stroke="url(#fbGold)"
          strokeWidth="1.5"
          opacity="0.55"
        />
        <circle cx="322" cy="112" r="14" fill="url(#fbEmerald)" />
        <circle cx="102" cy="306" r="9" fill="url(#fbGold)" />
      </svg>
    </div>
  )
}

export default SculptureFallback
