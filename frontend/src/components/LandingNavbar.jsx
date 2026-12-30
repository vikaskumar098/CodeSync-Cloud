import { useState } from "react"
import { ArrowRight, Menu, X } from "lucide-react"

const NAV_LINKS = [
  { label: "Platform", href: "#platform" },
  { label: "Features", href: "#features" },
  { label: "Developers", href: "#developers" },
  { label: "Documentation", href: "#documentation" },
]

function LandingBrandMark({ size = 30 }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ldBrandGrad" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8568EE" />
            <stop offset="55%" stopColor="#6041D8" />
            <stop offset="100%" stopColor="#4022A5" />
          </linearGradient>
        </defs>
        <path
          d="M15 9.5L6.5 18.2C5.5 19.2 5.5 20.8 6.5 21.8L15 30.5"
          stroke="url(#ldBrandGrad)"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25 9.5L33.5 18.2C34.5 19.2 34.5 20.8 33.5 21.8L25 30.5"
          stroke="#4022A5"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 13.5L25.2 20L20 26.5L14.8 20L20 13.5Z"
          fill="#6041D8"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="20" r="2.2" fill="#FFFFFF" />
      </svg>
      <span className="font-display font-bold tracking-tight text-xl text-[#17172B] leading-none">
        Code<span className="text-[#6041D8]">Sync</span>
      </span>
    </span>
  )
}

function LandingNavbar({ onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleAnchor = (e, href) => {
    e.preventDefault()
    setMobileOpen(false)
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-10 pt-4">
      <div className="max-w-7xl mx-auto lg-glass rounded-[22px] h-16 px-5 sm:px-7 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="hover:opacity-90 transition-opacity shrink-0"
          aria-label="CodeSync Home"
        >
          <LandingBrandMark size={28} />
        </button>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchor(e, item.href)}
              className="text-sm font-medium text-[#777991] hover:text-[#6041D8] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("/login")}
            className="text-sm font-medium text-[#17172B] hover:text-[#6041D8] px-3.5 py-2 transition-colors"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/dashboard")}
            className="lg-btn-primary text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-2"
          >
            <span>Launch Workspace</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden lg-neu p-2 rounded-xl text-[#17172B]"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden mt-3 max-w-7xl mx-auto lg-glass rounded-3xl p-5 space-y-4">
          <nav className="flex flex-col gap-2.5">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleAnchor(e, item.href)}
                className="text-sm font-medium text-[#17172B]/85 hover:text-[#6041D8] py-1.5"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-2.5 pt-3 border-t border-white/70">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onNavigate("/login")
              }}
              className="lg-btn-neu text-sm py-2.5 rounded-full"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onNavigate("/dashboard")
              }}
              className="lg-btn-primary text-sm py-2.5 rounded-full inline-flex items-center justify-center gap-2"
            >
              <span>Launch Workspace</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </header>
  )
}

export { LandingBrandMark }
export default LandingNavbar
