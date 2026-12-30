/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#06110F",
        surface: "#0B1916",
        forest: "#0B211D",
        emeraldDeep: "#063B32",
        champagne: "#DBC39A",
        mint: "#A7DCC5",
        ivory: "#F5F0E6",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "Inter", "system-ui", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        champagne: "0 12px 40px rgba(219, 195, 154, 0.16)",
        emerald: "0 20px 60px rgba(6, 59, 50, 0.45)",
      },
    },
  },
  plugins: [],
}
