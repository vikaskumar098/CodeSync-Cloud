<div align="center">

# ⚡ CodeSync-Cloud

### **Version 2.0**

**"Code Together. Build Together. Ship Together."**

A real-time, password-protected collaborative cloud IDE featuring conflict-free `Y.Text` editing, live named cursors, audio-only WebRTC voice chat, and isolated multi-language Docker code execution.

![Version](https://img.shields.io/badge/version-2.0.0-6041D8?style=for-the-badge)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Yjs](https://img.shields.io/badge/Yjs-CRDT-9B6DFF?style=for-the-badge)
![Monaco](https://img.shields.io/badge/Monaco-Editor-007ACC?style=for-the-badge&logo=visual-studio-code&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Sandboxes-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Audio--Only-22C58B?style=for-the-badge)

[**View Repository**](https://github.com/vikaskumar098/CodeSync-Cloud) · [**System Architecture**](docs/architecture/system-architecture.md) · [**Installation Guide**](docs/guides/installation.md) · [**Security Audit**](SECURITY_AUDIT.md) · [**Changelog**](CHANGELOG.md)

</div>

---

## 02. Project Overview

**CodeSync-Cloud** is a browser-based collaborative development platform that lets developers create **private, password-protected coding rooms**, edit shared files simultaneously without merge conflicts, track live collaborator cursors and selections, talk over integrated audio-only voice chat, and execute code across **7 languages** inside isolated non-root Docker containers.

**Problem It Solves:** Setting up identical local toolchains, pasting snippets into chat apps, and running untrusted shared code on developer machines slows down pair programming, interviews, and remote study sessions. CodeSync-Cloud replaces that friction with one shareable room protected by server-side password verification and ephemeral sandbox isolation.

---

## 03. Project Purpose

CodeSync-Cloud was built to make collaborative engineering feel immediate and safe:

- **Remote Developer Collaboration:** Bring teammates into one live workspace from any browser with zero IDE installation.
- **Real-Time Programming:** Character-level CRDT synchronization keeps concurrent edits deterministic and conflict-free.
- **Shared Coding Environments:** Execute JavaScript, TypeScript, Python, Java, C, C++, and Go inside uniform, resource-capped containers.
- **Team Productivity:** Keep code, team chat, active presence, diagnostics, and audio voice communication side by side.
- **Accessible Cloud Development:** Designed to run cleanly on a local Windows/macOS/Linux machine and scale toward AWS ECS Fargate.

---

## 04. Project Objectives

- Build a responsive, dual-theme collaborative cloud IDE powered by Monaco Editor.
- Enable conflict-free real-time synchronization (`Y.Text`, `Y.Map`, `Y.Array`) with live named collaborator cursors.
- Enforce **private, password-protected workspace access** across HTTP APIs, Yjs WebSockets, Voice signaling, and code execution.
- Provide secure, isolated multi-language code execution with zero browser `eval()` and zero host Docker privileges on the main server.
- Integrate audio-only WebRTC voice collaboration without requesting camera access.
- Maintain honest, transparent engineering documentation separating implemented capabilities from planned roadmap items.

---

## 05. Application Preview

All screenshots below are captured directly from the live running CodeSync-Cloud v2.0 application (with MongoDB and Docker execution active).

| Landing Page (Soft Lavender Glassmorphism & 3D Hero) | Launch Workspace (Private Password Creation) |
| :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing-page.png) | ![Launch Workspace](docs/screenshots/02-launch-workspace.png) |
| *Floating 3D workspace stage with Launch Workspace & Join Workspace CTAs.* | *Mandatory Workspace Name, Project Name, password strength meter & confirm validation.* |

| Join Workspace Modal (Frosted Glass) | Authentication / Session Entry |
| :---: | :---: |
| ![Join Workspace](docs/screenshots/03-join-workspace.png) | ![Authentication](docs/screenshots/04-authentication.png) |
| *Live workspace lookup, show/hide password toggle, and server-side verification.* | *Profile display-name entry with transparent `private-workspace-password` status.* |

| Developer Studio Dashboard | Collaborative Code Editor (Graphite Dark) |
| :---: | :---: |
| ![Dashboard](docs/screenshots/05-dashboard.png) | ![Code Editor](docs/screenshots/06-code-editor.png) |
| *Private workspace cards, live server room telemetry, Docker status & join by ID.* | *Monaco Editor with breadcrumb bar, status bar, multi-tab layout, and Run controls.* |

| Multi-File Explorer & Tabs | Live Collaboration & Team Chat |
| :---: | :---: |
| ![File Explorer](docs/screenshots/07-file-explorer.png) | ![Live Collaboration](docs/screenshots/08-live-collaboration.png) |
| *Atomic file creation, rename, delete, search filter, and language-aware tabs.* | *Two real users connected simultaneously with Yjs-synced room chat.* |

| Multiplayer Named Cursors & Selection | Integrated Audio-Only Voice Chat |
| :---: | :---: |
| ![Multiplayer Cursors](docs/screenshots/09-multiplayer-cursors.png) | ![Voice Chat](docs/screenshots/10-voice-chat.png) |
| *Live remote green cursor pill (`Rahul`), selection range, and Follow Cursor control.* | *Draggable, resizable, minimizable floating WebRTC audio panel (zero video/camera).* |

| Real Docker Execution Output (4-Tab Terminal) | Ivory Light Theme |
| :---: | :---: |
| ![Terminal Output](docs/screenshots/11-terminal-output.png) | ![Ivory Light Theme](docs/screenshots/12-theme-switcher.png) |
| *Real `exit 0` stdout from isolated Node.js 20 Docker container (`557ms`).* | *Dedicated `codesync-ivory-light` Monaco theme and warm ivory semantic palette.* |

<div align="center">

| Mobile Responsive Landing Page (`390×844`) |
| :---: |
| <img src="docs/screenshots/13-mobile-responsive.png" alt="Mobile Responsive" width="300" /> |
| *Full-width stacked CTAs, collapsible navbar menu, and readable mobile layout.* |

</div>

---

## 06. Key Features (Honest Implementation Inventory)

Status legend: **✅ Implemented** · **🟡 Partial / Transitional** · **🗓️ Planned**

### A. Workspace Management
- **✅ Private Workspace Creation:** Mandatory Workspace Name, Project Name, Password, and Confirm Password with unique generated Room IDs (`<slug>-<hex>`).
- **✅ Post-Creation Invitation Modal:** One-click copy for Room ID and invite link (`/room/<roomId>?invite=<code>` — **never** includes the password).
- **✅ Owner Security Controls (`Lock` tab):** View owner/online/offline members, reset password, regenerate invite link, remove collaborators, and close workspaces.
- **✅ Persistent Workspace Records:** Saved in MongoDB (`codesync.workspaces` with unique index `roomId_1`) with automatic in-memory fallback when MongoDB is unreachable.

### B. Authentication & Security
- **✅ Password-Protected Rooms:** `crypto.scrypt` (`N=16384, r=8, p=1, keylen=64`) + random 16-byte salt + `crypto.timingSafeEqual`.
- **✅ Brute-Force Lockout:** Sliding-window limit (`5` failed password attempts / `15 min` per `IP:roomId`, `429` + `Retry-After`).
- **✅ Signed Short-Lived Room Tokens:** HMAC-SHA256 (`2h` TTL) bound to `roomId`, `userId`, `username`, `role`, and `tokenVersion`.
- **✅ WebSocket & Execution Authorization:** Yjs WS, Voice WS, and `POST /api/execute` verify tokens before access (`401`/`403`/`404`). Password reset, member removal, and room close kick sockets immediately (`4001`).
- **🗓️ Full User Accounts & OAuth:** Email/password registration and GitHub OAuth accounts are planned (profiles currently use persistent browser `userId`s).

### C. Collaborative Code Editor
- **✅ Monaco Editor:** Multi-tab bar, breadcrumb navigation, status bar (`Ln/Col`, UTF-8, language, WS state, active theme), keyboard shortcuts (`Ctrl+S`, `Ctrl+B`, ``Ctrl+` ``), configurable font size, word wrap, minimap, and line numbers.
- **✅ Multi-File Explorer:** Flat validated create/rename/delete, live filename filter, cross-file project Search tab, and file download.
- **🗓️ Nested Folders & ZIP Export:** Planned for a future release.

### D. Real-Time Synchronization
- **✅ Character-Level `Y.Text` CRDT:** Concurrent edits merge cleanly across multiple browsers inside isolated `y-websocket` rooms.
- **✅ Atomic Transactions & Idle Eviction:** File operations wrap inside `ydoc.transact()`; idle rooms evict from RAM after `ROOM_IDLE_TTL_MS`.
- **🗓️ Persistent Yjs Snapshot History:** Yjs document buffers currently live in RAM (MongoDB stores workspace metadata & credentials).

### E. Live Cursor Presence
- **✅ Named Remote Cursors & Selections:** Yjs Awareness renders unique color-coded carets, floating username pills, translucent selection ranges, and overview-ruler markers.
- **✅ Follow Collaborator Mode:** Jump straight to a teammate's active file and cursor position from the `Room` tab.

### F. Voice Collaboration
- **✅ Audio-Only WebRTC Voice Chat:** Dedicated `/voice/<roomId>` signaling channel strictly requesting microphone audio (`video: false`, zero `<video>` tags), mute/unmute, Web Audio API speaking detection (VAD), auto-reconnect, cleanup on leave, and draggable/resizable/minimizable floating UI.
- **ℹ️ Topology Note:** P2P mesh scales well up to `8` concurrent speakers (`MAX_VOICE_PEERS_PER_ROOM`); larger calls require an SFU (e.g., LiveKit).

### G. Code Execution
- **✅ Isolated Multi-Language Sandbox (`executor/`):** Executes **JavaScript**, **TypeScript**, **Python**, **Java**, **C**, **C++**, and **Go** inside disposable non-root Docker containers (`--network none`, `--read-only`, `--tmpfs /tmp`, `--cap-drop ALL`, `--security-opt no-new-privileges`, `UID 65534`, CPU/RAM/PID/timeout caps).
- **✅ Main Server Isolation:** `backend/server.js` holds **no Docker socket** and proxies execution over internal HTTP with `X-Executor-Token` and rate limiting (`12` runs / `60s`).
- **✅ Previously Verified:** 38/38 live Docker execution tests across all 7 languages (see [CODE_EXECUTION_ARCHITECTURE.md](CODE_EXECUTION_ARCHITECTURE.md)).

### H. Terminal & Output
- **✅ 4-Tab Integrated Panel:** `Terminal` (stdin + run history), `Output` (stdout, stderr, exit code, duration, executing user), `Problems` (clickable compiler/runtime error jump-to-line), and `Debug Console` (structured telemetry).
- **🗓️ Interactive PTY Shell:** Full `xterm.js` container shell is planned (not yet implemented).

### I. AI Development Assistance
- **🟡 Context-Aware Prompt Builder:** Builds structured Explain / Debug / Refactor / Unit Tests prompts using the currently open file.
- **🗓️ Live Backend AI Inference:** Zero frontend API keys; backend-proxied LLM responses are planned for Phase 6.

### J. Theme Customization
- **✅ Dual IDE Themes:** Instant switching with persistence between **Graphite Dark** (`codesync-emerald`) and **Ivory Light** (`codesync-ivory-light`).
- **✅ Scoped Landing Aesthetic:** Soft Lavender Glassmorphism & Neumorphism + lazy-loaded Three.js 3D hero (`prefers-reduced-motion` aware).

---

## 07. Technology Stack

| Layer | Technologies Actually Used in This Repository |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, Tailwind CSS 3, Framer Motion, GSAP, Three.js / React Three Fiber / Drei, Lucide React, `@fontsource/space-grotesk`, `@fontsource/inter` |
| **Backend** | Node.js (ESM), Express 5, `ws`, `y-websocket` v1.5 (`bin/utils`), `helmet`, `cors` |
| **Database** | MongoDB (`mongodb` driver v8, `codesync.workspaces` collection + unique `roomId_1` index; automatic in-memory fallback) |
| **Real-Time Communication** | Yjs v13 (`Y.Text`, `Y.Map`, `Y.Array`, Awareness), `y-websocket` v3 (client), WebRTC audio-only P2P mesh (`voiceSignaling.js` + `voiceClient.js`) |
| **Code Editor** | Monaco Editor (`@monaco-editor/react`), custom `remoteCursors.js` decorations |
| **Sandboxed Execution** | Standalone Node HTTP worker (`executor/`) spawning Alpine/OpenJDK/Node/Go Docker containers |
| **Containers & Local Ops** | Multi-stage hardened `Dockerfile` (non-root `USER node`, `/health` check), `docker-compose.yml` (`internal: true` network) |
| **Target Cloud Deployment** | Amazon ECR, AWS ECS Fargate, Application Load Balancer *(target architecture documented — not yet deployed)* |

---

## 08. System Architecture

```text
Developer Browser (React 19 + Monaco Editor)
  │
  ├── REST API (JSON + Bearer room token) ──► Express 5 Backend (backend/server.js :3000)
  │     ├── /api/workspaces/* (create, info, join, members, security)
  │     ├── /api/execute & /api/execute/languages
  │     └── /api/status, /health, /api/health
  │
  ├── WebSocket (Yjs CRDT + Cursors) ───────► ws /<roomId>?token=<hmac>
  │     └── Verified before upgrade; Y.Text, Y.Map, Y.Array & Awareness
  │
  └── WebSocket (Voice Signaling) ──────────► ws /voice/<roomId>?token=<hmac>
        └── Token-bound SDP/ICE relay; P2P audio only (video: false)

Express 5 Backend
  │
  ├── MongoDB (codesync.workspaces)
  │     └── scrypt password hashes, ownerUserId, members[], revokedUserIds[], tokenVersion
  │
  └── Internal HTTP Proxy (X-Executor-Token) ► Executor Worker (executor/server.js :4000)
        └── Ephemeral Docker sandboxes (no network, read-only rootfs, non-root UID 65534)
```

Full architectural details: [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) · [CODE_EXECUTION_ARCHITECTURE.md](CODE_EXECUTION_ARCHITECTURE.md)

---

## 09. Project Workflow

1. **Enter Studio:** Visitor lands on `/` (with optional `/login` display-name entry).
2. **Launch Workspace:** Clicking **Launch Workspace →** opens the creation modal (`/dashboard?action=create`) requiring Workspace Name, Project Name, Password, and Confirm Password.
3. **Private Room Provisioning:** Backend generates a unique Room ID, hashes the password with `scrypt`, saves the `PRIVATE` document in MongoDB, issues a signed owner token, and redirects the owner into the editor with the Invitation Modal.
4. **Share Invitation:** Owner copies the Room ID or invite link (`/room/<roomId>?invite=<code>` — password never in URL) and sends the password separately.
5. **Join Workspace:** Teammate clicks **Join Workspace ↗** on `/` (or opens the invite link), enters Room ID + Password, and submits.
6. **Server Authorization:** Backend checks lockout, closed/revoked state, invite version, and password hash (`timingSafeEqual`), then issues a signed room token.
7. **Collaborate:** Browser connects to Yjs WS (`/<roomId>?token=`), Voice WS (`/voice/<roomId>?token=`), and Docker execution (`/api/execute` with `Bearer` token).
8. **Revoke / Rotate:** Owner can reset the password, regenerate the invite link, remove collaborators, or close the room from the **Lock** tab — immediately disconnecting unauthorized sessions with close code `4001`.

---

## 10. Local Installation Guide

See [docs/guides/installation.md](docs/guides/installation.md) for complete setup and troubleshooting.

### Prerequisites
- **Git**, **Node.js 20+**, **npm 10+**
- **MongoDB 6+** *(optional — falls back cleanly to in-memory store if offline)*
- **Docker Desktop** *(optional — required only for live code execution)*

### Clone & Install

```bash
git clone https://github.com/vikaskumar098/CodeSync-Cloud.git
cd CodeSync-Cloud

# Install backend dependencies
cd backend && npm ci

# Install frontend dependencies
cd ../frontend && npm ci
```

### Environment Variables

Configure values using [`.env.example`](.env.example) and [`executor/.env.example`](executor/.env.example). Never commit `.env` files or secrets.

### Build Sandbox Images (Windows PowerShell — Optional)

```powershell
cd executor
.\build-sandboxes.ps1
```

### Run Services Locally

```bash
# Terminal 1: Isolated Execution Worker (optional, requires Docker)
cd executor && npm start

# Terminal 2: Backend Server (http://localhost:3000)
cd backend && npm start

# Terminal 3: Frontend Dev Server (http://localhost:5173)
cd frontend && npm run dev
```

### Verification Commands

```bash
cd backend && npm test       # 16 unit + security + WS integration tests
cd frontend && npm test      # 14 helper, diagnostic & password-strength tests
cd frontend && npm run lint  # ESLint (0 errors)
cd frontend && npm run build # Vite production bundle
```

---

## 11. Project Structure

```text
CodeSync-Cloud/
├── backend/
│   ├── server.js               # Express 5 HTTP/WS gateway, auth middleware, SPA host
│   ├── workspaces.js           # Private workspace service, scrypt, HMAC tokens, MongoDB store
│   ├── voiceSignaling.js       # Room-isolated audio-only WebRTC signaling server
│   ├── execution.js            # Validated, rate-limited proxy to isolated executor worker
│   ├── public/                 # Pre-built production frontend bundle served at :3000
│   └── test/server.test.js     # 16 automated unit & security integration tests
├── executor/
│   ├── server.js               # Standalone Docker sandbox worker (:4000)
│   ├── languages.js            # 7-language runtime definitions & resource caps
│   ├── build-sandboxes.ps1     # Windows script to build 5 hardened runtime images
│   ├── sandboxes/              # Non-root Dockerfiles (node-ts, python, java, c-cpp, go) + run.sh
│   └── .env.example            # Executor environment variable template
├── frontend/
│   ├── src/App.jsx             # History routing, room token verification, Yjs lifecycle
│   ├── src/components/         # Landing, Modals, Dashboard, Editor, Terminal, Voice, Security
│   ├── src/layouts/MainLayout.jsx
│   ├── src/styles/             # global.css (Graphite Dark + Ivory Light) & landing.css
│   └── src/utils/              # yjs.js, remoteCursors.js, voiceClient.js, storage.js, helpers.js
├── docs/
│   ├── screenshots/            # 13 real live application screenshots
│   ├── architecture/           # system-architecture.md
│   └── guides/                 # installation.md, workspace-guide.md, collaboration-guide.md
├── Dockerfile                  # Hardened multi-stage image (non-root USER node)
├── docker-compose.yml          # Isolated app + executor internal network topology
├── .env.example                # Root environment variable template
├── CHANGELOG.md                # Release history
├── SECURITY_AUDIT.md           # Dependency CVE & control tracking
└── FEATURE_ROADMAP.md          # Planned roadmap phases
```

---

## 12. Security

Only **implemented and verified** controls are listed below:

- **Password Hashing:** `crypto.scrypt` (`N=16384, r=8, p=1, keylen=64`) with per-workspace 16-byte random salt and `crypto.timingSafeEqual` verification.
- **No Credential Exposure:** Passwords are never stored in plaintext, logged, returned in API responses, or placed in invitation URLs. `passwordHash` and `revokedUserIds` are stripped from responses.
- **Brute-Force Protection:** `5` failed password attempts / `15 min` per `IP:roomId` (`429` + `Retry-After`).
- **Zero-Trust WebSocket & API Authorization:** Yjs WS, Voice WS, and `POST /api/execute` verify HMAC-SHA256 room tokens (including `tokenVersion`, `revokedUserIds`, and `closed`) before granting access. Token presence is verified **before** workspace lookup to block room enumeration.
- **Immediate Revocation:** Password resets, member removals, and workspace closures disconnect active Yjs and Voice sockets immediately (`4001`).
- **Identity Binding:** Voice signaling and code execution bind strictly to token-verified `userId`/`username`.
- **Execution Isolation:** Browser `eval()` is removed; untrusted code runs only inside `--network none --read-only --cap-drop ALL --user 65534:65534` containers spawned by the separate `executor/` worker.
- **HTTP & WS Hardening:** `helmet`, `x-powered-by` disabled, explicit CORS & WS `Origin` allowlists, `256 KiB` JSON cap, `1 MiB` WS payload cap, malformed-frame disconnect (`1003`), idle room eviction.

Remaining open items (HTTPS/`wss://` via ACM on AWS ALB, full user accounts, CSP tightening, residual upstream `monaco-editor` → `dompurify` advisory) are tracked honestly in [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

---

## 13. Version 2.0 Improvements

- **Visual Redesign:** Soft Lavender Glassmorphism & 3D Floating Hero landing page (with `Launch Workspace →` and `Join Workspace ↗` frosted glass modal) plus fully refactored **Graphite Dark** and **Ivory Light** IDE themes.
- **Private Workspace System:** MongoDB-backed password-protected rooms (`scrypt` + HMAC tokens), invite modal (no password in URL), owner security controls (`Lock` tab), and instant `4001` revocation.
- **Multiplayer Collaboration:** Character-level `Y.Text` CRDT sync, live named collaborator cursors with selection ranges & overview-ruler markers, Follow Cursor mode, and room-isolated audio-only WebRTC Voice Chat.
- **Secure Multi-Language Execution:** Dedicated two-service Docker execution architecture supporting JS, TS, Python, Java, C, C++, and Go + 4-tab Terminal (`Terminal`, `Output`, `Problems`, `Debug Console`).
- **Bug Fixes & Hardening:** Fixed `Dockerfile` missing backend modules (`execution.js`, `voiceSignaling.js`, `workspaces.js`), fixed opaque background rendering in `VoiceChatPanel`, eliminated `eval()`, fixed Yjs seed-race bug, removed unused packages (`socket.io`, `y-socket.io`), and added 30 automated backend/frontend tests.
- **Documentation & Visual Assets:** Added 13 live application screenshots, organized `docs/` architecture & guides, and synced `.env.example` templates.

---

## 14. Future Roadmap

Not yet implemented — tracked in [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md):

1. Full user accounts (email/password login, GitHub OAuth, Owner/Admin/Editor/Viewer RBAC).
2. Persistent Yjs document snapshots, file version history, nested folders, and ZIP export.
3. Live backend-proxied AI coding assistant (zero frontend API keys).
4. GitHub repository import, branches, diffs, commits, and pull requests.
5. Interactive container shell via `xterm.js` and SFU voice scaling (LiveKit/mediasoup).
6. Production AWS deployment automation (Terraform, ACM HTTPS/`wss://`, Secrets Manager, CloudWatch, GitHub Actions CI/CD).

---

## 15. Contribution Guidelines

Contributions, bug reports, and documentation improvements are welcome:

1. Fork the repository and create a descriptive feature branch (`feat/...` or `fix/...`).
2. Keep changes scoped and never commit `.env` files, secrets, or `node_modules`.
3. Run all checks before opening a Pull Request:
   ```bash
   cd backend && npm test
   cd ../frontend && npm test && npm run lint && npm run build
   ```
4. Update relevant docs in `docs/` or `CHANGELOG.md` if behavior changes.
5. Submit a Pull Request clearly describing the change and test results.

---

## 16. Author

**Vikas Kumar**

- GitHub: [https://github.com/vikaskumar098](https://github.com/vikaskumar098)
- LinkedIn: [https://www.linkedin.com/in/vikas0905/](https://www.linkedin.com/in/vikas0905/)

---

## 17. Project Conclusion

CodeSync-Cloud v2.0 transforms a basic collaborative editor prototype into a cohesive, security-conscious cloud IDE combining real-time CRDT editing, live collaborator cursors, audio-only voice chat, password-protected private workspaces, and isolated multi-language Docker execution—while keeping an honest, practical roadmap toward full cloud-native production scale.
