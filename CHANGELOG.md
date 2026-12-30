# Changelog — CodeSync-Cloud

All notable changes are documented here following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) principles.

## [2.0.0] — 2026-12-31 (Official Version 2.0 Release)

### Summary
Consolidates the full v2.0 evolution into the tagged `v2.0.0` release:
- Soft Lavender Glassmorphism & 3D Floating Hero landing page with **Launch Workspace →** (`/dashboard?action=create`) and **Join Workspace ↗** (`LandingJoinModal.jsx`).
- Password-protected private workspaces (MongoDB `codesync.workspaces`, `scrypt` hashing, brute-force lockout, HMAC room tokens, owner `Lock` tab, immediate `4001` revocation).
- Real-time multiplayer IDE (`Y.Text` CRDT, named collaborator cursors, Follow Cursor, audio-only WebRTC Voice Chat).
- Isolated 7-language Docker code execution worker (`executor/`) + 4-tab Terminal (`Terminal`, `Output`, `Problems`, `Debug Console`).
- Full Graphite Dark & Ivory Light theme system (`codesync-emerald` & `codesync-ivory-light`).
- Fixed `Dockerfile` to copy `execution.js`, `voiceSignaling.js`, and `workspaces.js` alongside `server.js`.
- Fixed `VoiceChatPanel` panel background opacity in both themes.
- Added 13 live application screenshots (`docs/screenshots/`), organized `docs/` architecture/guides, `executor/.env.example`, and comprehensive `README.md`.

## [2.5.0-private-workspaces] — 2026-12-31

### Added — Password-Protected Private Workspace System & WebSocket Authorization
- **Private Workspace Store & Auth (`backend/workspaces.js`, `backend/server.js`):** Every created workspace is `PRIVATE` and protected with a mandatory password hashed via `crypto.scrypt` (`N=16384, r=8, p=1, keylen=64` + 16-byte random salt + `timingSafeEqual`). Persisted in MongoDB (`workspaces` collection, unique `roomId` index) with graceful in-memory fallback when MongoDB is unavailable. Passwords and `passwordHash` are never logged, exposed in URLs, or returned in API responses.
- **Brute-Force Protection & Signed Tokens:** Sliding-window failed password limiter (`5` attempts / `15 min` per `IP:roomId`, `429` + `Retry-After`) and HMAC-SHA256 short-lived room tokens (`2h` TTL, bound to `roomId`, `userId`, `username`, `role`, and `tokenVersion`).
- **Protected Real-Time & Execution Channels (`backend/server.js`, `backend/voiceSignaling.js`, `backend/execution.js`):** Yjs WebSocket upgrades (`/<roomId>`), Voice Chat signaling upgrades (`/voice/<roomId>`), and `POST /api/execute` require a valid room token verified on the server (`401`/`403`/`404`). Voice signaling and code execution bind strictly to token-verified `userId`/`username` (preventing client spoofing). Checking token presence before workspace lookup blocks unauthenticated room enumeration.
- **Owner Security Controls:** Added `POST /api/workspaces/:roomId/security/password` (rotates `tokenVersion` & `inviteCode` and kicks non-owner Yjs/Voice sockets with `4001`), `POST /api/workspaces/:roomId/security/regenerate-invite`, `DELETE /api/workspaces/:roomId/members/:targetUserId` (adds to `revokedUserIds` + kicks sockets `4001`), `POST /api/workspaces/:roomId/security/close` (kicks all sockets `4001`), and `GET /api/workspaces/:roomId/members` (owner + online/offline members).
- **Frontend Private Workspace Experience (`DashboardView.jsx`, `WorkspaceInviteModal.jsx`, `JoinWorkspaceView.jsx`, `WorkspaceSecurityPanel.jsx`, `CollaborationSidebar.jsx`, `Navbar.jsx`, `MainLayout.jsx`, `App.jsx`):** Mandatory password + confirm + strength bar + show/hide on workspace creation; post-creation invitation modal (Room ID + invite link without password); Join Workspace screen auto-populating ID from invite URL with server-side error handling; Lock tab in editor right sidebar with member status and owner controls; immediate UI lock-out on `4001`/`1008`/`1006` revocation or stale token.
- **Tests:** Backend tests **16/16 passing** (all 10 required private workspace security scenarios + brute-force `429` + cross-room isolation + Y.Text/cursors/voice); frontend tests **14/14 passing** (including `scorePasswordStrength`).

## [2.4.0-multiplayer] — 2026-12-31

### Added — Named Collaborative Cursors (`Y.Text`) & Audio-Only WebRTC Voice Chat
- **Dedicated WebRTC audio signaling (`backend/voiceSignaling.js`, `backend/server.js`):** Isolated `/voice/<roomId>` WebSocket signaling server (separate from Yjs doc sync) with Origin validation, room isolation, targeted offer/answer/ICE relay, mute/speaking state broadcast, stale-session replacement, ping/pong cleanup, and max `8` mesh peers (SFU/LiveKit documented for larger rooms).
- **Character-level `Y.Text` CRDT & Named Cursors (`utils/yjs.js`, `utils/remoteCursors.js`, `EditorPanel.jsx`):** Migrated collaborative editing to per-file `Y.Text` (backward compatible with legacy `yFiles` strings), added stable persistent `userId`, vivid collaborator color palette, floating username pill above each remote caret, selection highlighting, overview-ruler markers, instant disconnect/switch cleanup, and **Follow Collaborator** mode.
- **Audio-Only Voice Client & Floating Panel (`utils/voiceClient.js`, `components/VoiceChatPanel.jsx`):** Strictly audio-only WebRTC (`video: false`, zero `<video>` tags), Web Audio API speaking detection (VAD), mute/unmute, speaking rings, auto-reconnect, full track cleanup, and a **draggable, resizable, minimizable** dark glass floating panel.
- **Upgraded Multiplayer IDE Layout:** Graphite Dark palette (`#0D1016`, `#0E1117`, purple `#9B6DFF` & emerald `#22C58B` accents — Ivory Light preserved), Top toolbar with Save / Run / Share / Voice Chat / Profile, Left sidebar with Explorer / **cross-file Search** / Source Control / **Runtimes** / Settings, Right panel (`CollaborationSidebar.jsx`) with **Participants** (active file, voice icon, Follow button), **Team Chat**, **AI Assistant**, and **Activity Feed**.
- **Tests:** Backend tests `15 → 16` (all passing, including concurrent `Y.Text` merge, relative cursor shift remap, and full 2-room WebRTC signaling lifecycle); frontend tests `12 → 13` (all passing, including cross-file search); zero `<video>` tags verified.

## [2.3.0-lavender-landing] — 2026-12-31

### Changed — Soft Lavender Glassmorphism & 3D Floating Landing Page
- **Scoped stylesheet (`src/styles/landing.css`):** Isolated `.cs-landing` soft lavender palette (`#EEF0FF`, `#E5E9F8`, `rgba(255,255,255,0.55)`, `#6041D8`, `#4022A5`, `#DCD9FA`, `#17172B`, `#777991`, `rgba(255,255,255,0.8)`), frosted glass cards, deep purple focus surface, raised/inset neumorphic surfaces, and `prefers-reduced-motion` support—leaving the authenticated IDE workspace themes (Emerald Dark & Ivory Light) untouched.
- **3D Purple Metallic Sculpture (`components/three/LavenderSculpture.jsx`, `LavenderSculptureFallback.jsx`):** Lazy-loaded React Three Fiber purple chrome ribbon + frosted pearl ring + floating droplets with studio `<Lightformer>` lighting and SVG fallback.
- **Floating 3D Hero Stage (`components/landing/HeroScene3D.jsx`):** Mouse-responsive perspective stage featuring curved side-rail lip, tilted frosted workspace plane, popping deep-purple focus gauge card (live `/api/status`), floating code preview, mini collaboration presence card, floating terminal window, and stacked mobile/tablet fallback.
- **Full Landing Page & Navbar (`LandingNavbar.jsx`, `LandingPage.jsx`):** Floating glass navbar with `Platform`, `Features`, `Developers`, `Documentation`, `Sign In`, `Launch Workspace`; interactive collaboration switcher, Emerald/Ivory Monaco preview toggle, interactive 7-language sandbox spec selector, AI/GitHub cards, neumorphic feature grid, real documentation index links, Final CTA, and footer.

## [2.2.0-ivory-light] — 2026-12-31

### Fixed — Complete Ivory Light Theme Audit & Semantic Token System
- **Root cause:** Workspace components hardcoded 260+ dark hex/Tailwind classes (`#06110F`, `#081512`, `#071311`, `#0B1916`, `#F5F0E6`, `#A7DCC5`, `#DBC39A`), causing dark panels and unreadable text when `data-theme="light"` was active.
- **Centralized tokens (`src/styles/global.css`):** Added full semantic CSS custom property matrices for both Emerald Dark (`:root` / `[data-theme="dark"]`) and Ivory Light (`[data-theme="light"]` using exact `#F7F5EF`, `#EFEDE5`, `#FFFEFA`, `#F1EFE8`, `#FFFFFF`, `#252820`, `#686B61`, `#92948A`, `#456B55`, `#77947B`, `#C5A978`, `#DEDCD2`, `#E9E7DE`, `#DCE8DC`, `#38845A`, `#B98235`, `#C45151`).
- **Dedicated Monaco theme (`EditorPanel.jsx`):** Added `codesync-ivory-light` with complete syntax highlighting, selection, find/replace, bracket match, suggest/hover widgets, context menus, error/warning/info markers, minimap, and scrollbars, plus immediate `monaco.editor.setTheme()` switching without page refresh.
- **Refactored all workspace screens:** Migrated `Navbar`, `Sidebar`, `FileExplorer`, `EditorPanel`, `TerminalPanel` (all 4 tabs), `ChatPanel`, `UsersList`, `SettingsPanel`, `MainLayout`, `AppShell`, `AuthView`, `DashboardView`, `FeaturePanels`, and `BrandMark` to semantic tokens — zero hardcoded dark leftovers outside the intentionally dark-scoped `LandingPage`.
- **Added IDE polish:** Editor breadcrumb bar, bottom status bar (`Ln/Col`, UTF-8, language, WS state, active theme), and quick one-click Dark/Light toggles in both `Navbar` and `AppShell`.

## [2.1.0-execution] — 2026-12-30

### Added — Isolated Multi-Language Code Execution Architecture
- **Dedicated Executor Worker (`executor/`):** Standalone HTTP worker on `:4000` (`executor/server.js`, `executor/languages.js`, `executor/Dockerfile`, `executor/build-sandboxes.ps1`, `executor/sandboxes/run.sh`) plus 5 hardened non-root sandbox Dockerfiles (`node-ts`, `python`, `java`, `c-cpp`, `go`) with `--network none`, `--read-only`, `--tmpfs /tmp:rw,exec,nosuid,nodev,size=64m`, `--cap-drop ALL`, `--security-opt no-new-privileges`, `--user 65534:65534`, CPU/RAM/swap/PID/ulimit caps, zero host bind-mounts, output truncation (`64 KiB`), and `docker rm -f` timeout cleanup.
- **Backend Execution Proxy (`backend/execution.js`, `backend/server.js`):** Added `GET /api/execute/languages` and `POST /api/execute` with strict validation, sliding-window rate limiting (`12` runs / `60s`), shared `X-Executor-Token` auth, and honest `503` responses when Docker/worker is offline. Main backend holds **zero** Docker privileges.
- **Frontend Run & 4-Tab Terminal (`Navbar.jsx`, `TerminalPanel.jsx`, `MainLayout.jsx`, `App.jsx`, `helpers.js`):** Connected Run button to `POST /api/execute` with live language selector (7 languages), `stdin` input, recent execution history, clickable compiler/runtime diagnostics (**Problems** tab jumping Monaco cursor to line/col), and **Debug Console** telemetry.
- **Docker Compose & Docs:** Added `docker-compose.yml` (internal-only bridge network isolating `executor` from `app` public network) and [CODE_EXECUTION_ARCHITECTURE.md](CODE_EXECUTION_ARCHITECTURE.md).
- **Tests:** Backend tests `10 → 15` (all passing); frontend tests `10 → 12` (all passing); **38/38 live Docker sandbox execution tests passing** across JavaScript, TypeScript, Python, Java, C, C++, and Go (Hello World, math/functions, stdin, compile/runtime errors, timeout, `exit=137` memory limit, `UID=65534 RO=True NET=BLOCKED`, and 4-way concurrency).
- **Sandbox fixes discovered during live testing:** Added `@types/node@20.17.16` to `node-ts` (fixes TS `fs` stdin import), pre-warmed immutable `/opt/gocache` in `go` image, and gave Go `32 MiB` `fsize` / `128m` `/tmp` limits (dropped Go from 15s timeout to `~1.3s`).

## [2.0.0-design] — 2026-12-30

### Added — Emerald + Champagne Visual Experience & 3D Identity
- **Design System (`tailwind.config.js`, `src/styles/global.css`, `src/components/BrandMark.jsx`):**
  - Implemented the **Emerald + Champagne** palette (`#06110F`, `#0B1916`, `#0B211D`, `#063B32`, `#DBC39A`, `#A7DCC5`, `#F5F0E6`, `rgba(167,220,197,0.18)` borders) with self-hosted **Space Grotesk** + **Inter** (`@fontsource`) and an original CodeSync geometric brand mark.
  - Added Ivory Light editor readability mode while documenting Burgundy + Rose Gold strictly as an alternate unmixed proposal.
  - Added subtle technical grid, star particles, atmospheric gradients, accessible focus rings, and `prefers-reduced-motion` support.
- **3D Hero & Full Landing Page (`components/three/LiquidSculpture.jsx`, `LandingNavbar.jsx`, `LandingPage.jsx`):**
  - Built an interactive lazy-loaded **Three.js / React Three Fiber** organic liquid-chrome sculpture (deep emerald + champagne gold intertwined ribbons, halo accent, floating metallic droplets) with procedural studio `<Lightformer>` reflections, continuous floating, mouse-responsive tilt, WebGL context-loss handling, and an SVG fallback.
  - Built 8 scroll-revealed (`gsap` + `ScrollTrigger`) sections: Platform Overview, Real-Time Collaboration, AI-Powered Development, Secure Code Execution, Cloud Workspace, GitHub Integration, Developer Experience, and Final CTA.
- **Full Application Views (`AppShell.jsx`, `AuthView.jsx`, `DashboardView.jsx`, `FeaturePanels.jsx`, `utils/storage.js`):**
  - Zero-dependency History API routing covering `/`, `/login`, `/register`, `/dashboard`, `/workspaces`, `/ai`, `/github`, `/teams`, `/profile`, `/settings`, and `/room/:roomId` (preserving legacy `?username=` links).
  - Dynamic **Yjs room switching** via `createRoomSession(roomId)` so users can create, save, search, invite, and switch real WebSocket rooms without page reloads.
  - Upgraded **Collaborative Code Editor**: custom `codesync-emerald` & `codesync-ivory` Monaco themes, multi-tab bar with close buttons, Explorer file filter, active-file download, keyboard shortcuts (`Ctrl+S`, `Ctrl+B`, ``Ctrl+` ``), stacked collaborator avatars, live `wordWrap`/`minimap`/`lineNumbers` settings, and collapsible in-editor AI prompt builder panel.
  - All pending backend capabilities (Auth accounts, AI inference, GitHub OAuth, multi-language sandbox, MongoDB persistence) honestly surface live `/api/status` flags with zero fake data or fake responses.
- **Vite Config (`vite.config.js`):** Added `/api` and `/health` dev proxy to `:3000` and manual code-splitting chunks (`three`, `motion`, `yjs`).
- **Expanded Tests:** Frontend helper tests expanded `7 → 10`; backend `/api/status` now exposes `authMode`, `databaseMode`, `aiMode`, and `githubMode`.

## [1.1.0-phase1] — 2026-12-30

### Security
- **Removed unsafe browser `eval()` execution** in `frontend/src/App.jsx` (prevented collaborator-driven XSS and global `console.log` hijacking). Execution is explicitly gated until Phase 5's isolated multi-language sandbox is built.
- **Hardened WebSocket upgrades** in `backend/server.js`: added `Origin` header validation (allowlist + same-host), strict room-name regex (`/^[a-zA-Z0-9_-]{1,64}$/`), `maxPayload` cap (default `1 MiB`), room/connection limits, repeat malformed-frame disconnect (`1003`), and idle room eviction (`ROOM_IDLE_TTL_MS`) to prevent unbounded RAM growth.
- **Added HTTP hardening** via `helmet`, disabled `x-powered-by`, added `cors` with explicit origin allowlist, and limited JSON request body parsing to `256kb`.
- **Protected secrets in Git**: added `.env`, `.env.*`, `!.env.example`, and `yjs-data/` to `.gitignore`.
- **Removed unused dependencies & patched CVEs**:
  - Backend: removed unused `socket.io` and ran `npm audit fix` → **7 → 0 vulnerabilities**.
  - Frontend: removed unused `y-socket.io` (dropped native `leveldown`) and `@tailwindcss/vite`, ran `npm audit fix` (`vite` upgraded to `7.3.8`) → **20 → 2 vulnerabilities** (remaining: transitive `dompurify` via `monaco-editor`).
- **Hardened `Dockerfile`**: layer-cached `package*.json` installs with `npm ci`, backend `--omit=dev --omit=optional`, `NODE_ENV=production`, non-root `USER node`, and `HEALTHCHECK` against `/health`.

### Fixed
- **Fixed ~50.5% Yjs seed-race overwrite bug** in `frontend/src/utils/yjs.js`: default `index.js` is now seeded only after the initial `provider.on("sync")` event completes inside a `ydoc.transact()` guard, and the provider uses `{ connect: false }` until a user joins.
- **Fixed invalid avatar hex colors (~6.28% rate)** by replacing unpadded random hex generation with deterministic `pickAvatarColor()`.
- **Fixed unencoded / untrimmed `?username=`** using `URLSearchParams` and `sanitizeUsername()`, and added `?room=` / `/room/:id` room parsing.
- **Fixed broken `SettingsPanel` font-size control** by lifting reactive `fontSize` state into `App.jsx`.
- **Fixed blank `Sidebar` drawer** on `chat`, `terminal`, and `settings` tabs; clicking the terminal icon now toggles the output panel.
- **Fixed `Navbar` copy crash on plain HTTP** via `safeCopyText()` fallback and inline copied indicator (removed blocking `alert()` and dead `file-tab`/`glow-button` classes).
- **Fixed `FileExplorer` validation & atomicity**: trims/validates filenames, sorts files, wraps renames in `ydoc.transact()`, and auto-recovers if the active file is deleted/renamed remotely.
- **Fixed `MainLayout` unread chat badge** (`delta` counting on remote updates only).
- **Fixed `ChatPanel` message IDs & validation** (`crypto.randomUUID()` fallback, trimming, max length, hides delete button on other users' messages).
- **Fixed `UsersList` crash risk & React key** (stable `clientId` key, safe initial fallback).
- **Fixed light-theme inconsistencies** in `EditorPanel` and `TerminalPanel` using CSS custom properties.
- **Fixed `backend/server.js` static serving & routing**: CWD-independent `path.join(__dirname, "public")`, removed shadowed `app.get("/")`, added Express 5 SPA fallback (`/{*splat}`), JSON 404 for unknown `/api/*`, `GET /api/health`, `GET /api/status`, configurable `PORT`/`HOST`, and graceful `SIGTERM`/`SIGINT` shutdown.
- **Fixed `frontend/eslint.config.js`** (`motion` unused-vars pattern) → **4 errors → 0 errors**.
- **Fixed `backend/package.json`** (`"main": "server.js"`, `"dev": "node --watch server.js"`, `"test": "node --test"`).
- **Fixed `frontend/index.html` title** (`"CodeSync-Cloud — Real-Time Collaborative IDE"`).
- **Rebuilt stale `backend/public/`** bundle from current frontend source.

### Added
- `backend/test/server.test.js` (10 automated Node unit + HTTP/WS integration tests).
- `frontend/src/utils/helpers.js` and `frontend/src/utils/helpers.test.js` (7 unit tests).
- Live WebSocket connection status indicator (`Connected` / `Connecting` / `Offline`) in `Navbar`.
- Expanded language mappings in `getLanguageFromFilename()` (`.c`, `.h`, `.go`, `.jsx`, `.tsx`, `.md`, `.sh`, `.yml`, `.sql`, etc.).
- Updated `.env.example`, `README.md`, `SECURITY_AUDIT.md`, and `LOCAL_SETUP_GUIDE.md`.

## [1.0.0] — 2026-06-25 (Baseline Audited)
- Initial React 19 + Monaco + Yjs (`y-websocket` + `ws`) prototype with Docker multi-stage build (commit `4b55b1f`).
