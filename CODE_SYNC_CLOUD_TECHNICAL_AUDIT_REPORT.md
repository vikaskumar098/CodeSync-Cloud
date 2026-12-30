# CodeSync-Cloud — Technical Audit & Architecture Report

**Audit Date:** December 30, 2026  
**Repository:** https://github.com/vikaskumar098/CodeSync-Cloud.git  
**Branch / Commit Audited:** `main` @ `4b55b1f` ("Fix production websocket URL")  
**Audited By:** Senior Full Stack Developer, Cloud Architect, DevOps Engineer, Software Tester & Technical Documentation Specialist  
**Local Environment:** Windows, Node.js `v24.22.1`, npm `11.19.1`, git `2.56.0.windows.4`, Docker CLI `29.5.2` (MongoDB `8.2.2` detected on host, unused by app)

---

## 1. Executive Summary

**CodeSync-Cloud** is a lightweight, real-time collaborative code editor prototype built with **React 19 + Vite 7 + Monaco Editor** on the frontend and **Node.js + Express 5 + `ws` + `y-websocket` (Yjs CRDT)** on the backend, packaged in a multi-stage **Docker** container intended for **AWS ECS Fargate** behind an **Application Load Balancer (ALB)**.

The core synchronization concept works at the WebSocket protocol level: two Yjs clients connected to the same room path exchange `Y.Map` file updates, `Y.Array` chat messages, and awareness presence updates in real time. However, direct source-code inspection and live execution uncovered **significant discrepancies between README claims and actual implementation**, **critical security risks**, **multi-user reliability bugs**, **27 dependency vulnerability advisories** (7 backend, 20 frontend), and **production-readiness gaps** in persistence, horizontal scaling, container hardening, and CI/CD.

### Headline Findings

| Category | Status | Key Verified Finding |
| :--- | :---: | :--- |
| **README vs Source Accuracy** | Misaligned | README & `package.json` list **Socket.IO**, but the app actually uses raw **`ws` + `y-websocket`**. `/socket.io/` returns `404`. |
| **Room Management** | Hardcoded | All users join a single hardcoded room (`monaco-demo`) in `frontend/src/utils/yjs.js:4`. No room creation or switching UI exists. |
| **Real-Time Code Sync** | Flawed | Stores whole files as plain strings in `Y.Map` instead of `Y.Text` + `y-monaco`. Concurrent edits overwrite at file level; no live remote cursors. |
| **Data Integrity Bug** | High Risk | Default `index.js` is seeded before WS sync completes; empirical simulation showed **50.5% chance (101/200)** of overwriting an existing user's edits on join. |
| **Code Execution Security** | Critical | Runs arbitrary JavaScript in the browser via `eval(code)` (`App.jsx:291`) with full DOM/storage access; synced across collaborators; leaks overridden `console.log` on error. |
| **Authentication & Persistence** | Missing | Zero authentication, authorization, or database integration. All state lives in server RAM (`docs` Map) and is lost on restart. |
| **Stale Build Artifact** | Verified Bug | Committed `backend/public/assets/index-DNAMYAvS.js` predates commit `4b55b1f` and still hardcodes `ws://localhost:3000`. |
| **Frontend Lint & Dependencies** | Failing | `npm run lint` fails with **4 ESLint errors** (`motion` unused vars). Conflicting Tailwind v3 + v4 packages installed; unused `y-socket.io` pulls native `leveldown` into `frontend/`. |
| **Dependency Vulnerabilities** | High Risk | `npm audit`: **7 backend** (1 critical, 5 high, 1 moderate) and **20 frontend** (2 critical, 12 high, 4 moderate, 2 low). |
| **Docker & AWS Architecture** | Incomplete | Dockerfile runs as `root`, uses `npm install` before `COPY`, lacks `HEALTHCHECK` & `SIGTERM` handling, has no IaC/CI/CD in Git, and uses plain HTTP on ALB. |
| **Interactive Browser Testing** | Blocked | Servers started and verified HTTP `200`, WebSocket sync tested via Node client, but automated Chrome tests were **blocked** because Chrome remote debugging (`DevToolsActivePort`) was unavailable. |

---

## 2. Project Overview

### Git History

| Commit | Date | Author | Summary |
| :--- | :--- | :--- | :--- |
| `7a827fe` | 2026-06-14 | `vikaskumar098` | Initial commit - CloudIDE AWS deployment (33 files, incl. committed `backend/public/` bundle) |
| `1e5e0c7` | 2026-06-14 | `VIKAS KUMAR` | Create `README.md` for CodeSync project |
| `ebbff15` | 2026-06-25 | `vikaskumar098` | Add WebSocket debug/error/close logs to `backend/server.js` |
| `4b55b1f` | 2026-06-25 | `vikaskumar098` | Update `frontend/src/utils/yjs.js` to compute WS URL dynamically outside localhost (`backend/public/` was **not** rebuilt) |

### What Exists Today (Verified from Source)

- **Landing / Join screen** (`JoinScreen.jsx`): Username input only (persisted in `?username=` URL query parameter).
- **Collaborative workspace** (`MainLayout.jsx`): Navbar, icon sidebar, file explorer, online users list, Monaco Editor, read-only output terminal panel, real-time team chat panel, and settings panel.
- **Backend server** (`backend/server.js`, 51 lines): Serves static files from `public/`, exposes `GET /health`, and attaches a `ws` WebSocketServer delegating connections to `setupWSConnection` from `y-websocket/bin/utils`.
- **Single-container build** (`Dockerfile`, 29 lines): Multi-stage `node:20-alpine` image building `frontend/dist` and copying it into `backend/public`.

### What README Claims vs Reality

| README Claim | Verified Reality |
| :--- | :--- |
| Socket.IO real-time backend & client | **False.** Uses `ws` (`^8.21.0`) + `y-websocket` (`^1.5.0` backend / `^3.0.0` frontend). `socket.io` and `y-socket.io` are installed but never imported; `/socket.io/` returns HTTP `404`. |
| Users can join rooms | **Partial.** Single hardcoded room `monaco-demo`; no UI or routing to create/join distinct rooms (though server isolates by WS URL path). |
| Multi-file workspace (create, manage, edit) | **Implemented with bugs.** Flat file list only (no folders), native `prompt`/`confirm`/`alert`, non-atomic rename, whole-string Y.Map storage. |
| Integrated Terminal Panel ("Code execution output") | **Misleading.** Read-only `<pre>` box displaying `console.log` output from client-side browser `eval()` of JavaScript only. No interactive shell or multi-language runtime. |
| AWS ECS Fargate + ECR + ALB deployment | **Partially verifiable.** README links to `http://code-editor-2078023735.ap-northeast-1.elb.amazonaws.com/` (not probed during local audit). No Terraform, CloudFormation, ECS task definitions, or GitHub Actions workflows exist in the repository. |
| "HTTPS + Custom Domain", Auth, DB, AI, GitHub, CI/CD | Listed under Future Improvements in README — confirmed **not implemented**. |

---

## 3. Technology Stack

### Backend (`backend/package.json`)

| Package | Range | Locked | Status in Code |
| :--- | :---: | :---: | :--- |
| `express` | `^5.2.1` | `5.2.1` | **Used** — static serving & `GET /health` |
| `ws` | `^8.21.0` | `8.21.0` | **Used** — `WebSocketServer` attached to Node `http.Server` |
| `y-websocket` | `^1.5.0` | `1.5.0` | **Used** — imports `setupWSConnection` from `y-websocket/bin/utils` |
| `yjs` | `^13.6.30` | `13.6.30` | **Peer/Transitive** — CRDT engine used by `y-websocket` |
| `socket.io` | `^4.8.3` | `4.8.3` | **Unused** — dead dependency adding 3 high-severity transitive advisories |

**Language / Runtime:** JavaScript (ES Modules, `"type": "module"`), Node.js (`20-alpine` in Docker, `24.22.1` locally).  
**Database:** None (in-memory `Map` in `y-websocket/bin/utils`). Optional `y-leveldb`/`leveldown@5.6.0` is pulled transitively but disabled unless `YPERSISTENCE` is set.  
**Authentication:** None.  
**Test framework:** None (`npm test` prints error and exits `1`).  
**Dev script issue:** `"dev": "npx nodemon server.js"` — `nodemon` is **not** in `devDependencies`.

### Frontend (`frontend/package.json`)

| Package | Range | Locked | Status in Code |
| :--- | :---: | :---: | :--- |
| `react` / `react-dom` | `^19.1.1` | `19.2.6` | **Used** — UI framework (wrapped in `<StrictMode>`) |
| `vite` | `^7.1.7` | `7.3.3` | **Used** — dev server & bundler |
| `@monaco-editor/react` | `^4.7.0` | `4.7.0` | **Used** — code editor component |
| `yjs` | `^13.6.30` | `13.6.30` | **Used** — `Y.Doc`, `Y.Map`, `Y.Array`, unused `Y.Text` |
| `y-websocket` | `^3.0.0` | `3.0.0` | **Used** — `WebsocketProvider` (major mismatch vs backend `1.5.0`!) |
| `framer-motion` | `^12.40.0` | `12.40.0` | **Used** — animations (triggers ESLint `no-unused-vars` errors) |
| `lucide-react` | `^1.16.0` | `1.16.0` | **Used** — UI icons |
| `tailwindcss` | `^3.4.19` | `3.4.19` | **Used** — via `postcss.config.js` |
| `@tailwindcss/vite` | `^4.3.0` | `4.3.0` | **Unused** — Tailwind v4 plugin conflicting with v3 setup |
| `y-monaco` | `^0.1.6` | `0.1.6` | **Unused** — intended for CRDT editor binding & cursors |
| `y-socket.io` | `^1.1.3` | `1.1.3` | **Unused** — pulls Node native `leveldown@5.6.0` into frontend |
| `eslint` | `^9.36.0` | `9.39.4` | **Used** — flat config (`eslint.config.js`), currently failing |

> **Important Version Constraint:** `y-websocket@3.0.0` removed the `./bin/utils` export (`exports` only exposes `.` and `./package.json`). Do **not** blindly bump `backend/package.json` to `y-websocket@3.x` without migrating to `@y/websocket-server` or a custom Yjs server (e.g., Hocuspocus).

---

## 4. Complete Architecture

See [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md) for expanded sequence diagrams and data-model details.

```mermaid
flowchart LR
    U1["Browser Tab 1 (React + Monaco)"]
    U2["Browser Tab 2 (React + Monaco)"]
    ALB["AWS ALB (HTTP :80)"]
    ECS["ECS Fargate Task (:3000)"]
    EXP["Express 5 (static + /health)"]
    WSS["ws WebSocketServer"]
    YWS["y-websocket/bin/utils (In-Memory Map)"]

    U1 -->|"HTTP + WS /monaco-demo"| ALB
    U2 -->|"HTTP + WS /monaco-demo"| ALB
    ALB --> ECS
    ECS --> EXP
    ECS --> WSS
    WSS --> YWS
```

### Frontend–Backend Communication

1. **HTTP:** On load, the browser fetches static SPA assets (from Vite `:5173` in dev, or `backend/public/` `:3000` in production/Docker). There are **zero REST API calls** from the frontend to the backend (`GET /health` is only for load-balancer health probes).
2. **WebSocket:** `frontend/src/utils/yjs.js` creates a singleton `WebsocketProvider(wsUrl, "monaco-demo", ydoc)` which opens a binary WebSocket to `ws://localhost:3000/monaco-demo` (local) or `ws(s)://<host>/monaco-demo` (non-local).
3. **CRDT & Awareness Sync:** Binary frames carry two Yjs message types handled by `y-websocket/bin/utils`:
   - Type `0` (`messageSync`): SyncStep1/SyncStep2/Update for `ydoc` (`files` `Y.Map` and `chat` `Y.Array`).
   - Type `1` (`messageAwareness`): Ephemeral user presence (`{ user: { username, color } }`).

---

## 5. Folder Structure Explanation

```text
CodeSync-Cloud/
├── .dockerignore              # Excludes node_modules, .env, .git, dist, README.md
├── .env.example               # Added during audit (documents active + planned env vars)
├── .gitignore                 # Missing .env / .env.* ignore rules (verified gap!)
├── Dockerfile                 # Multi-stage node:20-alpine build (frontend -> backend/public)
├── README.md                  # Portfolio README (contains outdated Socket.IO claims)
├── backend/
│   ├── package.json           # Express 5, ws, y-websocket 1.5, yjs, unused socket.io
│   ├── package-lock.json
│   ├── server.js              # HTTP server, static serving, /health, WS setup
│   └── public/                # Prebuilt SPA artifact (STALE: predates commit 4b55b1f!)
│       ├── index.html
│       ├── vite.svg
│       └── assets/
│           ├── index-DNAMYAvS.js   # Contains hardcoded ws://localhost:3000
│           └── index-DS8BfNUI.css
└── frontend/
    ├── index.html             # Still has <title>Vite + React</title>
    ├── package.json           # React 19, Vite 7, Monaco, Yjs, unused deps
    ├── package-lock.json
    ├── vite.config.js         # Minimal React plugin only (no proxy or @tailwindcss/vite)
    ├── tailwind.config.js     # Tailwind v3 config
    ├── postcss.config.js      # tailwindcss + autoprefixer
    ├── eslint.config.js       # ESLint 9 flat config
    ├── README.md              # Unedited Vite template README
    ├── public/vite.svg
    └── src/
        ├── main.jsx           # Entry point (<StrictMode>)
        ├── App.jsx            # State, awareness lifecycle, eval() runner
        ├── styles/global.css  # Tailwind directives + CSS theme vars
        ├── utils/yjs.js       # Y.Doc, yFiles, yChat, unused yText, WebsocketProvider
        ├── layouts/
        │   └── MainLayout.jsx # Navbar + Sidebar + conditional main pane
        └── components/
            ├── JoinScreen.jsx     # Landing/username form + social links
            ├── Navbar.jsx         # Brand, room ID copy, online count, Run button
            ├── Sidebar.jsx        # 5-icon rail + Files/Users drawer (blank on other tabs)
            ├── FileExplorer.jsx   # Flat CRUD over yFiles using prompt/confirm/alert
            ├── UsersList.jsx      # Online presence list from awareness states
            ├── EditorPanel.jsx    # Monaco Editor bound via Y.Map whole-string replacement
            ├── TerminalPanel.jsx  # Read-only stdout box
            ├── ChatPanel.jsx      # Shared team chat over yChat Y.Array
            └── SettingsPanel.jsx  # Theme toggle, font size (broken), Clear Team Chat
```

---

## 6. Local Setup Instructions

See [LOCAL_SETUP_GUIDE.md](LOCAL_SETUP_GUIDE.md) for full Windows step-by-step instructions. Summary:

1. **Backend:** `cd backend && npm ci && node server.js` (serves on `http://localhost:3000` and `ws://localhost:3000`).
2. **Frontend (Dev Mode):** `cd frontend && npm ci && npm run dev` (serves on `http://localhost:5173`).
3. **Database:** **None required** for current code. Local MongoDB `8.2.2` exists on this machine but is unused.
4. **Localhost API / CORS:** No frontend REST calls exist, so no CORS patch is required to run locally. `frontend/src/utils/yjs.js` automatically selects `ws://localhost:3000` when accessed via `localhost` or `127.0.0.1`.

---

## 7. Environment Configuration

- Created [`.env.example`](.env.example) without any secrets.
- `backend/server.js` does **not** load `.env` files automatically (`dotenv` is not installed).
- Only `y-websocket/bin/utils` and `y-websocket/bin/callback.js` currently read `process.env`:
  - `GC` (`"false"` or `"0"` disables Yjs garbage collection)
  - `YPERSISTENCE` (enables local LevelDB storage via `y-leveldb`)
  - `CALLBACK_URL`, `CALLBACK_OBJECTS`, `CALLBACK_TIMEOUT`, `CALLBACK_DEBOUNCE_WAIT`, `CALLBACK_DEBOUNCE_MAXWAIT` (plain HTTP only — note `callback.js:46` uses `data.length` instead of `Buffer.byteLength`, which breaks non-ASCII UTF-8 payloads)
- **Hardcoded values needing env vars:** port `3000` (`server.js:49`), room ID `"monaco-demo"` (`yjs.js:4`), WS URL (`yjs.js:39`).
- **Missing `.gitignore` guard:** `.gitignore` lacks `.env` and `.env.*`! Add them before ever creating local `.env` files.

---

## 8. Application Execution Instructions

| Mode | Command | URL | Notes |
| :--- | :--- | :--- | :--- |
| **Backend** | `cd backend && node server.js` | `http://localhost:3000` | Must be launched from `backend/` because `express.static("public")` is CWD-relative. |
| **Frontend Dev** | `cd frontend && npm run dev` | `http://localhost:5173` | Recommended for local dev; connects to `ws://localhost:3000`. |
| **Frontend Build** | `cd frontend && npm run build` | Outputs `frontend/dist/` | Succeeds in `6.89s` with `eval()` security warning. |
| **Frontend Lint** | `cd frontend && npm run lint` | N/A | Currently fails (`4 errors, 0 warnings`). |
| **Single-Origin Prod Simulation** | Copy `frontend/dist/*` → `backend/public/`, then `node server.js` | `http://localhost:3000` | Fixes stale committed `backend/public/` JS bundle. |
| **Docker (not run)** | `docker build -t codesync . && docker run -p 3000:3000 codesync` | `http://localhost:3000` | Not executed during audit (`~/.docker/config.json` sandboxed). |

> **Current Live Status:** Both backend (`:3000`) and frontend (`:5173`) were started and verified returning HTTP `200` during this audit.

---

## 9. Existing Feature Analysis

| Feature | Implemented? | Source File(s) | Notes |
| :--- | :---: | :--- | :--- |
| Join Screen (username) | Yes | `JoinScreen.jsx` | No auth, no room selector, unencoded query param |
| Workspace creation / room switching | **No** | `yjs.js:4` | Hardcoded `"monaco-demo"` |
| Real-time multi-user presence | Yes | `App.jsx`, `UsersList.jsx` | Yjs Awareness; unpadded hex color bug |
| Real-time code sync | Partial | `EditorPanel.jsx`, `yjs.js` | Whole-file string `Y.Map` overwrite (not character CRDT) |
| Live cursor tracking | **No** | `y-monaco` unused | Not wired |
| Monaco Editor | Yes | `EditorPanel.jsx` | 8 extensions mapped; others default to `javascript` |
| Multi-file CRUD (flat) | Partial | `FileExplorer.jsx` | Add/rename/delete via native browser dialogs; no folders |
| Terminal / Code Execution | Partial (Unsafe) | `App.jsx`, `TerminalPanel.jsx` | Client-side `eval()` JS only; no shell or backend sandbox |
| Real-time Team Chat | Yes | `ChatPanel.jsx`, `MainLayout.jsx` | `Y.Array`; no sender ownership enforcement |
| Settings (Theme & Font Size) | Partial (Buggy) | `SettingsPanel.jsx`, `global.css` | Light theme partial; font size change ineffective |
| REST Backend APIs | **No** | `server.js` | Only `GET /health` (+ shadowed `GET /`) |
| Database Persistence | **No** | `y-websocket/bin/utils` | In-memory only (optional `YPERSISTENCE` unset) |
| Authentication / Authorization | **No** | — | Anyone can impersonate any username or delete data |

---

## 10. Testing Results

> **Important Transparency Note:** Interactive Chrome browser automation could **not** execute because Chrome remote debugging was unavailable (`ENOENT: C:\Users\vikas\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). Every item below distinguishes clearly between **Verified via live HTTP/WebSocket/Node execution**, **Code-verified only**, and **Not tested in browser**.

| Feature | Expected Behavior | Actual Behavior (Verified) | Test Result | Bugs Discovered | Recommended Solution |
| :--- | :--- | :--- | :---: | :--- | :--- |
| Frontend dev server loading | `http://localhost:5173/` serves HTTP `200` HTML | Returned `200 text/html bytes=629` | **PASS** | `<title>` is `"Vite + React"` | Update `frontend/index.html` title & metadata |
| Backend HTTP static serving | `http://localhost:3000/` serves SPA `index.html` | Returned `200 text/html bytes=473` | **PASS (with bug)** | Serves **stale** `index-DNAMYAvS.js` (hardcoded `ws://localhost:3000`); shadows `app.get("/")` JSON route | Rebuild `backend/public` or remove committed build artifact; use `path.join(__dirname, "public")` |
| Backend `/health` endpoint | Returns `200` JSON health status | Returned `200 {"message":"ok","success":true}` | **PASS** | Exposes `x-powered-by: Express`; no security headers | Disable `x-powered-by`; add `helmet` |
| Backend SPA deep-link routing (`/room/abc`) | Serves `index.html` for client routes | Returned `404 Cannot GET /room/abc` | **FAIL** | Missing SPA fallback route | Add catch-all route after static/API routes |
| Backend `/api/rooms` & `/socket.io/` | API or Socket.IO responds if implemented | Both returned `404` | **FAIL (vs README)** | No REST APIs; Socket.IO not mounted | Update README; add REST APIs for rooms/projects |
| CORS on `/health` | Controlled `Access-Control-Allow-Origin` header | `null` (no CORS headers) | **INFO / GAP** | No CORS middleware configured | Add `cors` with explicit origin allowlist when adding REST APIs |
| WebSocket Origin validation | Rejects untrusted origins | Connection from `https://evil-attacker.example` opened (`TEST1: true`) | **FAIL (Security)** | No `verifyClient` / Origin check | Validate `Origin` header on HTTP upgrade |
| Real-time Y.Map code sync | Edits propagate to peer in same room | Client 2 received `"// edited by user 1"` (`TEST2: true`) | **PASS** | Whole-file string replacement loses concurrent edits | Switch to per-file `Y.Text` + `y-monaco` `MonacoBinding` |
| Room isolation (server-side) | Separate WS paths don't leak data | `other-room` did not receive `monaco-demo` file (`TEST3: true`) | **PASS** | Frontend hardcodes `"monaco-demo"` | Add room creation/joining via URL `/room/:id` |
| Real-time chat sync | Chat pushed to `Y.Array` propagates | Client 2 received `[{"id":1,"username":"alice",...}]` (`TEST4: true`) | **PASS** | Unowned delete/clear; `Date.now()` ID collisions | Add server-verified auth + `crypto.randomUUID()` |
| Malformed WS frame handling | Server rejects safely without crashing | Server stayed alive (`TEST5: true`), logged `Error: Unexpected end of array` | **PASS (with gap)** | Keeps offending socket connected; no rate limit | Close socket on repeated protocol errors; add rate limiting |
| Awareness spoofing test | Rejects spoofed identity | Client 2 received spoofed awareness message (`TEST6: 1`) | **FAIL (Security)** | Zero auth/identity binding on WS messages | Verify JWT on upgrade & bind server-side user identity |
| In-memory persistence | Data survives reconnects while running | Reconnected client still received `"// edited by user 1"` (`TEST8: true`) | **PASS (RAM only)** | Memory leak (docs never evicted) & lost on restart | Add Redis/DB persistence + TTL eviction |
| WS payload size limit | Rejects oversized payloads (e.g., >1 MB) | Accepted & synced **2 MB (`2097152` bytes)** single file (`TEST11`) | **FAIL (Security)** | `ws` default `maxPayload` is 100 MiB | Configure explicit `maxPayload` (e.g., 1 MB) |
| Seed race on join | Joining user must not overwrite room code | Overwrote User A's edit **101/200 times (50.5%)** in Yjs merge simulation | **FAIL (Critical Bug)** | `yjs.js:12-22` seeds before `provider.on("sync")` | Wait for initial sync before seeding, or seed server-side |
| Default `index.js` execution | Prints `27` | Node `eval()` simulation printed `"27\n"` | **PASS (logic)** | Uses unsafe browser `eval()` | Replace with sandboxed execution backend |
| Error during `eval()` | Prints error & restores `console.log` | `console.log` remained hijacked (`CONSOLE_LOG_STILL_HIJACKED_AFTER_THROW: true`) | **FAIL** | Missing `finally` block in `App.jsx` | Wrap restore inside `finally` (and eliminate `eval`) |
| Python code execution | Executes Python or explains unsupported | `ReferenceError: print is not defined` | **FAIL** | Runs all languages through JS `eval()` | Disable Run for unsupported langs; add sandboxed backend |
| Avatar hex color generator | Always valid 6-digit `#rrggbb` | **6.28% (6,280/100,000)** invalid hex colors | **FAIL** | Missing `.padStart(6, "0")` in `App.jsx:131-136` | Pad hex string or pick from curated palette |
| Username URL encoding & trim | `"Alice & Bob"` preserved; whitespace blocked | `"Alice & Bob"` truncated to `"Alice "`; `"?username=%20"` truthy | **FAIL** | Missing `encodeURIComponent` & `.trim()` | Use `URLSearchParams` + `.trim()` validation |
| Frontend ESLint (`npm run lint`) | Zero errors | **4 errors, 0 warnings** (`motion` flagged in 4 files) | **FAIL** | `varsIgnorePattern: '^[A-Z_]'` misses `motion` | Use `^[A-Z_]|^motion$` or `eslint-plugin-framer-motion` / ignore pattern |
| Frontend production build (`npm run build`) | Builds cleanly without warnings | Built in `6.89s` (`index-YB2fjWuX.js`), warns about `eval()` | **PASS (with warning)** | Security warning on `App.jsx:291` | Replace `eval()` with sandboxed execution |
| Interactive Join/Monaco/File UI/Chat/Settings/Copy/Responsive in Chrome | Visual & interactive verification across 2 tabs & viewports | **Not executed** — Chrome `DevToolsActivePort` missing | **BLOCKED** | N/A (tooling prerequisite) | Enable `chrome://inspect/#remote-debugging` and re-run browser test suite |

---

## 11. Bugs and Issues (Prioritized)

### Critical / High Severity

1. **Client-Side `eval()` Remote/Self-XSS (`frontend/src/App.jsx:291`):** Code synced over Yjs is executed directly in every collaborator's browser context with full access to `window`, `document`, `localStorage`, cookies, and DOM. An attacker joining the hardcoded room can inject JS that executes when any victim clicks **Run**.
2. **Initial Seed Race Overwrites Collaborator Code (`frontend/src/utils/yjs.js:12-22`):** Seeds `index.js` immediately on module import before initial Yjs sync. ~50.5% probability of wiping existing edits whenever a new client joins.
3. **Zero Auth / Spoofable Awareness / Open Cross-Origin WebSockets (`backend/server.js:12-24`):** Any site or anonymous client can connect, read/overwrite code, spoof usernames, delete files, or clear chat.
4. **No Memory Eviction & 100 MiB Default WS Payload (`backend/server.js:12-14`):** `docs` Map grows unboundedly per unique WS URL path; `maxPayload` unset; simple DoS crashes the container OOM.
5. **Committed Stale Production Bundle (`backend/public/assets/index-DNAMYAvS.js`):** Still contains hardcoded `ws://localhost:3000`, breaking non-Docker `node server.js` production runs.
6. **Whole-File `Y.Map` String Sync (`frontend/src/components/EditorPanel.jsx:93-137`):** Defeats CRDT character-level collaboration; causes overwrites, cursor jumps, and lacks remote cursors.
7. **Missing `.env` / `.env.*` in `.gitignore`:** High risk of accidental secret leaks once env vars are introduced.

### Medium Severity

8. **`console.log` Permanently Hijacked on Error (`frontend/src/App.jsx:267-317`):** Missing `finally` block.
9. **Broken Settings Font Size (`frontend/src/components/SettingsPanel.jsx:42-53`):** Mutates `.monaco-editor` DOM node while `EditorPanel` is unmounted; `EditorPanel` never re-reads updated font size via state/props.
10. **Blank Sidebar Pane on `terminal`, `chat`, `settings` Tabs (`frontend/src/components/Sidebar.jsx:258-279`):** Leaves a 220px empty drawer; clicking `terminal` icon does nothing useful.
11. **`navigator.clipboard` Unhandled Crash on Plain HTTP (`frontend/src/components/Navbar.jsx:16-23`):** Fails on `http://<alb-dns>/` because Clipboard API requires HTTPS/localhost.
12. **Unread Chat Badge Logic Bug (`frontend/src/components/MainLayout.jsx:54-104`):** Increments by `+1` even on batch syncs and resets `previousLength` when switching tabs.
13. **Non-Atomic Rename & Orphaned Active File (`frontend/src/components/FileExplorer.jsx:132-182`):** Rename isn't wrapped in `ydoc.transact()`; deleting/renaming a file open in another peer's editor leaves them editing a deleted file key.
14. **Dependency Bloat & Major Mismatch:** Unused `socket.io` (backend), `y-socket.io` (frontend — pulls native `leveldown`!), `y-monaco`, `@tailwindcss/vite` (Tailwind v4 conflicting with v3).
15. **Dead `app.get("/")` Route & CWD-Relative Static Path (`backend/server.js:8,35-40`).**
16. **Dockerfile Hardening Gaps (`Dockerfile:1-29`):** Root user, `npm install` before `COPY`, no `HEALTHCHECK`, no `NODE_ENV=production`, no graceful `SIGTERM` handler.

### Low Severity

17. **Invalid 5-digit Hex Avatar Colors (~6.28% rate, `App.jsx:131-136`).**
18. **Unencoded / Untrimmed `username` (`JoinScreen.jsx:40`, `App.jsx:47-60`, `UsersList.jsx:53`).**
19. **ESLint Failures (`4 errors` on `motion` imports).**
20. **Missing CSS Classes (`file-tab`, `glow-button` in `Navbar.jsx:48,89`), Partial Light Theme (`EditorPanel.jsx:154,157`, `TerminalPanel.jsx:9`), Hardcoded Green Error Output (`TerminalPanel.jsx:29`), `key={index}` (`UsersList.jsx:25`), `id: Date.now()` (`ChatPanel.jsx:102`), `"Vite + React"` title (`frontend/index.html:7`), Personal Email Exposed (`JoinScreen.jsx:432`), `backend/package.json` `"main": "index.js"` and missing `nodemon`.**

---

## 12. Security Audit

### Summary by Domain

| Domain | Risk Level | Finding | Mitigation |
| :--- | :---: | :--- | :--- |
| **Code Execution** | **CRITICAL** | Unsandboxed browser `eval(code)` of collaborative input enables cross-user XSS / token theft. | Remove `eval()`; run code in ephemeral isolated backend sandboxes (gVisor/Firecracker/seccomp containers or Wasm) with CPU/RAM/time/no-network limits. **Never** run user code on host or mount Docker socket. |
| **Authentication / Authorization** | **CRITICAL** | No login, sessions, JWT, or RBAC; usernames are spoofable URL params. | Add OAuth/OIDC or JWT (HttpOnly, Secure, SameSite cookies) + room membership ACLs. |
| **WebSocket Security** | **HIGH** | No Origin check (`TEST1`), no auth on upgrade, no `maxPayload` (100 MiB default; 2 MB accepted in `TEST11`), no rate limit, no room count cap (`docs` Map memory leak), plain `ws://` on ALB. | Enforce `wss://`, Origin allowlist, JWT check on upgrade, `maxPayload: 1024 * 1024`, per-IP connection/message rate limits, idle room eviction. |
| **API Security & Headers** | **MEDIUM** | `x-powered-by: Express` exposed; no `helmet`/CSP/HSTS; no CORS policy; no request validation middleware. | Add `helmet`, disable `x-powered-by`, strict `cors`, schema validation (`zod`) on future APIs. |
| **Input Validation** | **MEDIUM** | Untrimmed/unvalidated filenames, chat length, query params. | Validate filenames against allowlist regex (block `..`, `/`, null bytes), limit chat message length, sanitize URL params. |
| **XSS (Chat)** | **LOW** | React JSX auto-escapes `msg.text` (good — no `dangerouslySetInnerHTML`). Risk lies in `eval()`. | Keep JSX escaping; add strict CSP header. |
| **Environment Variable Exposure** | **MEDIUM** | `.gitignore` does **not** ignore `.env` or `.env.*`. | Add `.env`, `.env.*`, `!.env.example` immediately; use AWS Secrets Manager/SSM in ECS. |
| **Docker Security** | **HIGH** | Runs as `root`; installs unnecessary build/optional deps (`leveldown`); unpinned `node:20-alpine` tag. | Add `USER node`, `--omit=dev`, digest pinning, `--read-only` root filesystem + `tmpfs` `/tmp`, Trivy/Docker Scout scanning. |
| **AWS IAM Permissions** | **UNKNOWN / UNVERIFIABLE** | No IaC or IAM policy JSON in Git. | Follow least-privilege: separate ECS Task Execution Role (ECR pull + CloudWatch Logs) from Task Role (scoped SSM/Secrets Manager, DynamoDB/S3/RDS only). Never embed AWS access keys. |

### Dependency Vulnerability Audit (`npm audit`)

- **Backend (7 total: 1 Critical, 5 High, 1 Moderate):**
  - `proxy-addr` (**CRITICAL**, CVSS 9.1, `GHSA-jqcg-44mw-7w3h`) — IP spoofing via IPv4-mapped IPv6 trust subnet
  - `ws` (**HIGH**, CVSS 7.5, `GHSA-37g9-w4hg-h9qr`, `GHSA-96hv-2xvq-fx4p`) — memory exhaustion DoS (unbounded automatic pong responses & tiny fragments); note `y-websocket@1.5.0` also pins `ws@^6.2.1` (`GHSA-37g9-w4hg-h9qr`)
  - `body-parser` (**HIGH**, CVSS 7.5, `GHSA-27r3-jxmh-p828`) — DoS via trailing bytes after compressed body
  - `engine.io` (**HIGH**, CVSS 7.5 — unused via `socket.io`)
  - `socket.io-adapter` (**HIGH** — unused via `socket.io`)
  - `socket.io-parser` (**HIGH**, CVSS 7.5 — unused via `socket.io`)
  - `qs` (**MODERATE**, CVSS 5.3)
- **Frontend (20 total: 2 Critical, 12 High, 4 Moderate, 2 Low):**
  - `vite` `7.0.0-7.3.7` (**CRITICAL**, `GHSA-p4f5-76q4-ffq7` RCE on network-exposed dev server + Windows `launch-editor` advisories)
  - `cross-spawn` `7.0.0-7.1.0` (**CRITICAL**, Windows command injection advisories `GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f`)
  - `dompurify` / `monaco-editor` (**HIGH** / **MODERATE** — 20+ DOMPurify advisories)
  - `brace-expansion`, `browserslist`, `js-yaml`, `nanoid`, `postcss`, `source-map-js`, `ws` (**HIGH**)
  - `engine.io`, `engine.io-client`, `socket.io-adapter`, `socket.io-parser` (**HIGH** — all unused via `y-socket.io`!)
  - `baseline-browser-mapping`, `postcss-selector-parser`, `semver` (**MODERATE**); `@babel/core`, `esbuild` (**LOW**)

> Removing unused `socket.io` (backend) and `y-socket.io` (frontend) immediately eliminates 4–5 high-severity advisories and drops the native `leveldown` build dependency!

---

## 13. DevOps and AWS Architecture Analysis

*(Analysis only — no AWS resources were created, modified, or deployed.)*

| Component | Current State (Verified / Inferred) | Gap / Risk | Recommended Improvement |
| :--- | :--- | :--- | :--- |
| **Dockerfile** | 2-stage `node:20-alpine`; `COPY` before `npm install`; `npm install`; runs as `root`; no `HEALTHCHECK` or `NODE_ENV=production` | Slow rebuilds, non-deterministic lockfiles, root container privilege, bloat | Copy `package*.json` first, `npm ci`, `--omit=dev`, `USER node`, `NODE_ENV=production`, `HEALTHCHECK` on `/health`, pin image digest, add `tini`/graceful shutdown |
| **Amazon ECR** | Mentioned in README; no lifecycle/scan config in repo | Unbounded old image storage costs; unscanned CVEs | Enable scan-on-push (or Trivy in CI), immutable image tags (SHA), lifecycle policy keeping last 10–20 images |
| **ECS Fargate** | README states app runs on Fargate; no task def JSON in repo | **Stateful RAM (`docs` Map) breaks multi-task scaling!** Users on Task A and Task B cannot collaborate | Back Yjs with Redis Pub/Sub (ElastiCache) + Postgres/S3 persistence; add graceful `SIGTERM` drain; use Fargate Spot for non-prod |
| **Application Load Balancer** | README links to `http://code-editor-2078023735.ap-northeast-1.elb.amazonaws.com/` | Plain HTTP (`ws://`), breaks Clipboard API, raw ELB DNS | Add Route 53 custom domain + ACM TLS cert, HTTPS `:443` listener (`wss://`), HTTP→HTTPS `:80` redirect, idle timeout tuned for WS (>60s), `/health` target check |
| **Networking & Security Groups** | Not in repo | Unverifiable whether ECS tasks are in public vs private subnets | Place ECS tasks in **private subnets**, ALB in public subnets; ALB SG allows `:80/:443` from `0.0.0.0/0`; ECS SG allows `:3000` **only from ALB SG**; NAT Gateway or VPC Endpoints (ECR/Logs/S3/Secrets) to cut cost |
| **IAM Roles** | Not in repo | Unverifiable least-privilege compliance | Separate Task Execution Role vs Task Role; use GitHub Actions OIDC (no static AWS keys!) |
| **Logging & Monitoring** | Console emoji logs only (`server.js`) | Unstructured text logs, no metrics/alarms/tracing | Use `pino` structured JSON logs → CloudWatch Logs with retention (14–30 days), CloudWatch alarms (5xx, WS errors, CPU/memory, target health), X-Ray/OpenTelemetry |
| **Auto Scaling** | Not in repo | Currently unsafe to scale >1 task due to in-memory Yjs state | Only enable target-tracking CPU/mem/ALB-request scaling **after** Redis Pub/Sub adapter is deployed |
| **Region Selection** | `ap-northeast-1` (Tokyo) | Suboptimal latency for India/South Asia users (~80–120ms vs ~20–40ms) | Consider `ap-south-1` (Mumbai) if primary users are in India, or CloudFront for static frontend assets |
| **CI/CD Pipeline** | None in repo | Manual Docker build & ECS push | GitHub Actions: lint + unit tests + `npm audit` + Trivy scan → build/push ECR via OIDC → deploy ECS staging/prod |

---

## 14. Missing Features

Confirmed absent in source code:
- Authentication, user accounts, RBAC, and user profiles
- Dynamic room creation, room URLs (`/room/:id`), and workspace management
- Database / durable object storage persistence
- Character-level CRDT editor binding (`Y.Text` + `y-monaco`) and live remote cursors
- Sandboxed multi-language code execution & real PTY terminal (`xterm.js`)
- Nested folder hierarchy, drag-and-drop, file search, download/export ZIP
- Code version history / snapshots
- Project sharing links & permissions (read-only / edit)
- AI coding assistant / explain / debug
- GitHub OAuth, repo clone/browse, commit/push
- Automated tests (unit, integration, E2E)
- CI/CD pipelines, Terraform/IaC, CloudWatch dashboards, HTTPS + custom domain, admin dashboard

---

## 15. Proposed New Features (All 25 Evaluated)

See [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md) for the complete 25-feature evaluation table (description, value, complexity, technologies, priority) and the 10-phase roadmap.

---

## 16. Recommended Technology Stack (Target Production Architecture)

- **Frontend:** React 19 + TypeScript + Vite 7 (patched) + Tailwind CSS (single version — v3 or v4 cleanly) + Monaco Editor + `y-monaco` + `xterm.js` (when sandboxed shell added)
- **Realtime Sync:** Hocuspocus or `@y/websocket-server` + `y-redis` (Redis Pub/Sub for horizontal scaling) + `Y.Text` per file
- **Backend API:** Node.js 22 LTS + Express 5 (or Fastify) + TypeScript + Zod + Helmet + `pino`
- **Database & Storage:** PostgreSQL (users, workspaces, permissions, snapshots metadata) + S3 (project snapshots/exports) + ElastiCache Redis (WS fan-out, rate limiting, presence cache)
- **Auth:** Auth.js / Clerk / Amazon Cognito / OAuth (GitHub + Google) with HttpOnly cookies
- **Secure Execution:** Isolated Judge0/Piston-style runner or dedicated ephemeral microVMs (AWS Firecracker / ECS Fargate isolated tasks with no egress, non-root, seccomp, read-only FS, strict CPU/mem/timeout)
- **AI:** Gemini API / OpenAI API proxied strictly through backend (never expose API keys to browser) with per-user rate/cost quotas
- **Testing:** Vitest + React Testing Library + Supertest + Playwright (multi-tab real-time E2E!)
- **DevOps & Cloud:** Docker (hardened multi-stage) + GitHub Actions (OIDC) + Terraform + Amazon ECR + ECS Fargate (private subnets) + ALB + ACM (HTTPS) + Route 53 + CloudWatch + Secrets Manager

---

## 17. Development Roadmap

Full 10-phase breakdown is documented in [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md):
1. Fix existing bugs, remove unused deps, patch CVEs, fix ESLint & stale build
2. Improve frontend UX, workspace routing (`/room/:id`), `Y.Text` + `y-monaco`, folders
3. Authentication & PostgreSQL/Redis persistence
4. Real-time collaboration upgrades (live cursors, chat ownership, reconnect UX)
5. Secure isolated multi-language code execution + interactive terminal
6. AI coding assistant (explain, refactor, debug)
7. GitHub integration (OAuth, clone, diff, commit/push)
8. CI/CD using GitHub Actions (OIDC, tests, Trivy, staged deploy)
9. Improved AWS architecture (Terraform, HTTPS/ACM, private subnets, Redis scaling)
10. Monitoring, SLOs, structured logging & production security

---

## 18. Priority-Wise Implementation Plan

| Priority | Sprint Focus | Concrete Outcomes |
| :--- | :--- | :--- |
| **P0 (Immediate)** | Safety & Stability | Remove `eval()` XSS vector; add `.env*` to `.gitignore`; fix `index.js` seed race; remove unused `socket.io`/`y-socket.io`; patch `vite`, `proxy-addr`, `ws`; harden Dockerfile (`USER node`, `npm ci`, `HEALTHCHECK`, `SIGTERM`). |
| **P1 (Core Product)** | True Collaboration | Migrate to `Y.Text` + `y-monaco` live cursors; dynamic room URLs; SPA fallback; fix Settings/Sidebar/Clipboard/hex-color bugs; add Playwright multi-tab tests. |
| **P2 (Persistence & Auth)** | Multi-User Platform | Add GitHub/JWT auth, PostgreSQL workspace persistence, Redis Pub/Sub adapter, RBAC, version snapshots. |
| **P3 (Differentiators)** | Cloud IDE Capabilities | Ephemeral sandboxed multi-language runner, AI assistant (backend-proxied), GitHub commit/push. |
| **P4 (Enterprise / Scale)** | Cloud Excellence | Terraform IaC, ALB HTTPS + Route 53, GitHub Actions OIDC CI/CD, CloudWatch alarms, admin dashboard, K8s/EKS (only if scale justifies it). |

---

## 19. Interview Explanation

**30-Second Pitch:**
> "CodeSync-Cloud is a real-time collaborative code editor built with React, Monaco Editor, Node.js, and Yjs CRDTs over WebSockets, containerized with Docker and deployed on AWS ECS Fargate behind an Application Load Balancer. After auditing the codebase, I identified key engineering improvements needed to move from prototype to production—including migrating from whole-file `Y.Map` replacement to character-level `Y.Text` + `y-monaco` bindings, replacing unsafe browser `eval()` with isolated container execution, adding Redis Pub/Sub + database persistence for multi-task ECS scaling, and hardening the Dockerfile, WebSocket origin checks, HTTPS termination, and CI/CD pipeline."

**Strong Technical Talking Points:**
- **Why Yjs CRDTs instead of naive WebSocket broadcast?** Conflict-free convergence under concurrent edits without central lock contention (and the bug I caught: storing whole files in `Y.Map` negates character-level merging and caused a 50.5% seed-race overwrite).
- **Why single-task ECS Fargate works for a demo, not horizontal scaling?** In-memory `docs` Map isn't shared across tasks; ALB sticky sessions don't connect two users routed to different tasks — Redis Pub/Sub or a stateful sync layer is required.
- **How to run untrusted user code safely?** Never `eval()` in collaborators' browsers and never execute on the host or mount `/var/run/docker.sock`; use ephemeral, unprivileged, network-isolated containers/microVMs with CPU, memory, PID, and wall-clock limits.
- **Why verify dependencies vs README?** Auditing caught that `socket.io` was unused while `ws` + `y-websocket` powered sync, and unused `y-socket.io` dragged native `leveldown` and CVEs into the React frontend.

---

## 20. Final Recommendations

1. **Do NOT leave the current public AWS URL accepting untrusted users** until `eval()` is removed, WebSocket origin/payload/auth protections are added, and HTTPS (`wss://`) is enabled.
2. **Fix P0 bugs before adding new features:** A clean, bug-free, CRDT-accurate collaborative editor with dynamic rooms, tests, and hardened CI/CD impresses recruiters and real users far more than an insecure prototype with 20 half-built features.
3. **Keep architecture right-sized:** Stay on **ECS Fargate + ElastiCache + RDS** (skip Kubernetes until multi-service orchestration complexity justifies EKS cost/ops).
4. **Update `README.md`** immediately to reflect `ws` + `y-websocket` accurately instead of Socket.IO, and remove committed `backend/public/` artifacts so Docker/build pipelines are the single source of truth.
5. **Re-run interactive Chrome browser tests** once Chrome remote debugging (`chrome://inspect/#remote-debugging`) is enabled to complete visual, responsive, and multi-tab UI sign-off.
