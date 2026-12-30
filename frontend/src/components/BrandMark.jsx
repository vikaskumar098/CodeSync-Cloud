function BrandMark({ size = 32, showWordmark = true, forceDark = false, className = "" }) {
  const wordmarkColor = forceDark ? "#F5F0E6" : "var(--brand-wordmark)"
  const accentColor = forceDark ? "#A7DCC5" : "var(--brand-wordmark-accent)"
  const diamondFill = forceDark ? "#063B32" : "var(--accent-primary)"
  const diamondStroke = forceDark ? "#DBC39A" : "var(--accent-champagne)"

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Left hex bracket */}
        <path
          d="M15 9.5L6.5 18.2C5.5 19.2 5.5 20.8 6.5 21.8L15 30.5"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Right hex bracket */}
        <path
          d="M25 9.5L33.5 18.2C34.5 19.2 34.5 20.8 33.5 21.8L25 30.5"
          stroke={diamondStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Synchronized center diamond node */}
        <path
          d="M20 13.5L25.2 20L20 26.5L14.8 20L20 13.5Z"
          fill={diamondFill}
          stroke={diamondStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="20" r="2.2" fill={forceDark ? "#DBC39A" : "#FFFFFF"} />
      </svg>

      {showWordmark && (
        <span
          className="font-display font-bold tracking-tight text-xl leading-none"
          style={{ color: wordmarkColor }}
        >
          Code<span style={{ color: accentColor }}>Sync</span>
        </span>
      )}
    </span>
  )
}

export default BrandMark
