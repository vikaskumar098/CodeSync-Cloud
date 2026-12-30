<div align="center">

<!-- Custom Animated Graphite + Purple + Emerald Banner -->
<img src="docs/assets/codesync-banner.svg" alt="CodeSync-Cloud Version 2.0 Banner" width="100%" />

<br /><br />

<!-- Animated Typing Headline -->
<a href="https://github.com/vikaskumar098/CodeSync-Cloud">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=700&size=28&duration=2600&pause=900&color=9B6DFF&center=true&vCenter=true&repeat=true&width=760&height=48&lines=Code+Together.;Collaborate+in+Real-Time.;Build+Something+Extraordinary.;Welcome+to+CodeSync-Cloud." alt="Typing SVG Headline" />
</a>

### **One Workspace. Multiple Developers. Infinite Possibilities.**

<p>
  <a href="https://github.com/vikaskumar098/CodeSync-Cloud/releases/tag/v2.0.0">
    <img src="https://img.shields.io/badge/Version-2.0.0-6041D8?style=for-the-badge&logo=semanticrelease&logoColor=white" alt="Version 2.0.0" />
  </a>
  <a href="https://github.com/vikaskumar098/CodeSync-Cloud">
    <img src="https://img.shields.io/badge/GitHub-CodeSync--Cloud-11151E?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
  </a>
  <img src="https://img.shields.io/badge/Sandboxes-7%20Languages-22C58B?style=for-the-badge&logo=docker&logoColor=white" alt="7 Isolated Languages" />
  <img src="https://img.shields.io/badge/Tests-30%20Passing-22C58B?style=for-the-badge&logo=checkmarx&logoColor=white" alt="30 Tests Passing" />
</p>

<!-- Prominent Navigation Badges -->
<p>
  <a href="#-application-showcase">
    <img src="https://img.shields.io/badge/Explore%20Project-%E2%86%92-6041D8?style=for-the-badge" alt="Explore Project" />
  </a>
  &nbsp;
  <a href="#-local-installation">
    <img src="https://img.shields.io/badge/Get%20Started-%E2%86%97-22C58B?style=for-the-badge&logoColor=08120F" alt="Get Started" />
  </a>
  &nbsp;
  <a href="docs/architecture/system-architecture.md">
    <img src="https://img.shields.io/badge/Architecture-Docs-1E2433?style=for-the-badge" alt="Architecture Docs" />
  </a>
  &nbsp;
  <a href="SECURITY_AUDIT.md">
    <img src="https://img.shields.io/badge/Security-Audit-1E2433?style=for-the-badge" alt="Security Audit" />
  </a>
</p>

<br />

<p>
  <sub>
    <a href="#-project-introduction">Overview</a> ·
    <a href="#-tech-stack">Tech Stack</a> ·
    <a href="#-application-showcase">Screenshots</a> ·
    <a href="#-feature-showcase">Features</a> ·
    <a href="#-system-architecture">Architecture</a> ·
    <a href="#-how-it-works">Workflow</a> ·
    <a href="#-local-installation">Install</a> ·
    <a href="#-version-20-changelog">v2.0 Release</a> ·
    <a href="#-author">Author</a>
  </sub>
</p>

</div>

---

## ✨ Project Introduction

**CodeSync-Cloud** is a modern, browser-based collaborative cloud IDE built so engineering teams, students, and interviewers can open one shared, **password-protected coding room** and build together immediately—with zero local toolchain setup.

| Question | Answer |
| :--- | :--- |
| **What is CodeSync?** | A real-time multiplayer IDE pairing **Monaco Editor**, conflict-free **`Y.Text` CRDT sync**, **audio-only WebRTC voice chat**, and **isolated Docker code execution**. |
| **Why was it developed?** | Traditional pair programming still falls back to screen-sharing blurry editors, pasting code into chat, and running untrusted snippets directly on laptops. |
| **What problem does it solve?** | Eliminates merge conflicts, replaces unsafe browser `eval()` with non-root ephemeral containers, and locks every collaborative room behind server-verified passwords. |
| **Who can use it?** | Remote software teams, technical interviewers, coding bootcamp cohorts, hackathon partners, and open-source contributors. |
| **What makes it different?** | **Honest security boundaries:** main gateway holds zero Docker socket privileges, passwords never enter URLs, and unimplemented roadmap items are transparently labeled. |

---

## 🧰 Tech Stack

<table>
  <tr>
    <th align="left" width="22%">Category</th>
    <th align="left">Technologies Used in CodeSync-Cloud</th>
  </tr>
  <tr>
    <td><strong>Frontend</strong></td>
    <td>
      <img src="https://skillicons.dev/icons?i=react,vite,tailwind,js,threejs&theme=dark" alt="Frontend Icons" height="36" /><br />
      <sub>React 19 · Vite 7 · Tailwind CSS 3 · Three.js / React Three Fiber · Framer Motion · GSAP · Space Grotesk &amp; Inter</sub>
    </td>
  </tr>
  <tr>
    <td><strong>Backend</strong></td>
    <td>
      <img src="https://skillicons.dev/icons?i=nodejs,express&theme=dark" alt="Backend Icons" height="36" /><br />
      <sub>Node.js (ESM) · Express 5 · <code>ws</code> · Helmet · CORS · <code>crypto.scrypt</code> &amp; HMAC-SHA256</sub>
    </td>
  </tr>
  <tr>
    <td><strong>Database</strong></td>
    <td>
      <img src="https://skillicons.dev/icons?i=mongodb&theme=dark" alt="Database Icons" height="36" /><br />
      <sub>MongoDB 8 (<code>codesync.workspaces</code>, unique <code>roomId_1</code> index) with graceful in-memory fallback</sub>
    </td>
  </tr>
  <tr>
    <td><strong>Real-Time Collaboration</strong></td>
    <td>
      <img src="https://img.shields.io/badge/Yjs-Y.Text%20CRDT-9B6DFF?style=flat-square" alt="Yjs" />
      <img src="https://img.shields.io/badge/y--websocket-Binary%20Sync-6041D8?style=flat-square" alt="y-websocket" />
      <img src="https://img.shields.io/badge/WebRTC-Audio--Only%20Mesh-22C58B?style=flat-square" alt="WebRTC Audio" />
      <img src="https://img.shields.io/badge/Monaco-Editor-007ACC?style=flat-square&logo=visual-studio-code&logoColor=white" alt="Monaco Editor" />
    </td>
  </tr>
  <tr>
    <td><strong>Cloud &amp; DevOps</strong></td>
    <td>
      <img src="https://skillicons.dev/icons?i=docker&theme=dark" alt="Docker Icon" height="36" /><br />
      <sub>Hardened Multi-Stage Dockerfile (non-root <code>USER node</code>) · Docker Compose internal network · 5 non-root runtime sandboxes<br />Target architecture (not yet deployed): AWS ECS Fargate · Amazon ECR · ALB</sub>
    </td>
  </tr>
  <tr>
    <td><strong>Development Tools</strong></td>
    <td>
      <img src="https://skillicons.dev/icons?i=git,github,vscode&theme=dark" alt="Dev Tools Icons" height="36" /><br />
      <sub>Git · GitHub · ESLint 9 · Node built-in Test Runner (<code>node --test</code>)</sub>
    </td>
  </tr>
</table>

---

## 📸 Application Showcase

> Every screenshot below was captured directly from the live running **CodeSync-Cloud v2.0.0** application with MongoDB and Docker sandboxes active—no mockups or generated UI images.

### 01. Landing Page &nbsp;·&nbsp; 02. Launch Workspace
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/01-landing-page.png" alt="CodeSync-Cloud Landing Page" width="100%" /><br />
      <sub><strong>01. Landing Page</strong> — Soft Lavender Glassmorphism, 3D floating workspace preview, and prominent <em>Launch Workspace</em> / <em>Join Workspace</em> CTAs.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/02-launch-workspace.png" alt="Launch Workspace Creation Modal" width="100%" /><br />
      <sub><strong>02. Launch Workspace</strong> — Mandatory Workspace Name, Project Name, Password, Confirm Password, live strength meter, and show/hide toggles.</sub>
    </td>
  </tr>
</table>

### 03. Join Workspace &nbsp;·&nbsp; 04. Developer Dashboard
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/03-join-workspace.png" alt="Join Private Workspace Modal" width="100%" /><br />
      <sub><strong>03. Join Workspace</strong> — Frosted glass modal with live workspace metadata lookup, password visibility toggle, and server-side <code>scrypt</code> verification.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/05-dashboard.png" alt="Developer Studio Dashboard" width="100%" /><br />
      <sub><strong>04. Developer Dashboard</strong> — Saved private rooms, live <code>/api/status</code> room counter, Docker sandbox readiness, and quick Join by Room ID.</sub>
    </td>
  </tr>
</table>

### 05. Collaborative Code Editor &nbsp;·&nbsp; 06. Live Named Cursors
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/06-code-editor.png" alt="Graphite Dark Collaborative Code Editor" width="100%" /><br />
      <sub><strong>05. Collaborative Code Editor</strong> — Graphite Dark Monaco IDE with breadcrumb navigation, status bar, multi-tab strip, and Run / Share / Voice controls.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/09-multiplayer-cursors.png" alt="Live Named Multiplayer Cursors" width="100%" /><br />
      <sub><strong>06. Live Named Cursors</strong> — Two real connected developers showing Rahul's emerald cursor pill, live selection range, and <em>Follow Cursor</em> control.</sub>
    </td>
  </tr>
</table>

### 07. Voice Collaboration &nbsp;·&nbsp; 08. Terminal & Code Output
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/10-voice-chat.png" alt="Audio-Only WebRTC Voice Chat Panel" width="100%" /><br />
      <sub><strong>07. Voice Collaboration</strong> — Draggable, resizable, minimizable floating WebRTC audio-only panel (strictly <code>video: false</code>, zero camera access).</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/11-terminal-output.png" alt="4-Tab Terminal and Real Docker Output" width="100%" /><br />
      <sub><strong>08. Terminal &amp; Code Output</strong> — Real isolated Node.js 20 Docker container execution (<code>exit 0</code>, <code>557ms</code>) across Terminal, Output, Problems &amp; Debug Console.</sub>
    </td>
  </tr>
</table>

<details>
<summary><strong>➕ View 5 Additional Live Screenshots (Auth, Multi-File Explorer, Team Chat, Ivory Light &amp; Mobile)</strong></summary>
<br />
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/04-authentication.png" alt="Session Authentication View" width="100%" /><br />
      <sub><strong>Session Entry (<code>/login</code>)</strong> — Transparent <code>private-workspace-password</code> status banner.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/07-file-explorer.png" alt="Multi-File Explorer and Tabs" width="100%" /><br />
      <sub><strong>Multi-File Explorer</strong> — Atomic create/rename/delete with <code>index.js</code>, <code>main.py</code>, <code>server.go</code> &amp; <code>utils.ts</code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/08-live-collaboration.png" alt="Real-Time Team Chat and Live Sync" width="100%" /><br />
      <sub><strong>Live Team Chat</strong> — Synced room messaging alongside active named cursor presence.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/12-theme-switcher.png" alt="Ivory Light Theme IDE" width="100%" /><br />
      <sub><strong>Ivory Light Theme</strong> — Dedicated <code>codesync-ivory-light</code> Monaco theme with warm ivory surfaces.</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/13-mobile-responsive.png" alt="Mobile Responsive Landing Page" width="280" /><br />
      <sub><strong>Mobile Responsive (<code>390×844</code>)</strong> — Full-width stacked hero actions and collapsible navigation.</sub>
    </td>
  </tr>
</table>
</details>

---

## 🧩 Feature Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>🔐 Password-Protected Private Rooms</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Every workspace is <code>PRIVATE</code> with <code>scrypt</code> hashing, <code>timingSafeEqual</code>, brute-force lockout (<code>5 / 15 min</code>), HMAC tokens, owner <strong>Lock</strong> tab, and instant <code>4001</code> socket revocation.
    </td>
    <td width="50%" valign="top">
      <h4>⚡ Real-Time <code>Y.Text</code> Synchronization</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Character-level CRDT editing over isolated <code>y-websocket</code> rooms merges concurrent edits without overwrites, backed by atomic <code>ydoc.transact()</code> file operations.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>🎯 Live Named Cursors &amp; Selections</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Every collaborator gets a unique high-contrast caret, floating username pill, translucent selection range, overview-ruler indicator, and one-click <strong>Follow Cursor</strong> mode.
    </td>
    <td width="50%" valign="top">
      <h4>🎙️ Integrated Audio-Only Voice Chat</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Dedicated <code>/voice/&lt;roomId&gt;</code> signaling, mute/unmute, Web Audio speaking rings (VAD), token-bound identity, auto-reconnect, and floating drag/resize UI. <em>Mesh scales up to 8 peers.</em>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>🐳 Isolated 7-Language Code Execution</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Dedicated <code>executor/</code> worker runs <strong>JS, TS, Python, Java, C, C++ &amp; Go</strong> inside <code>--network none --read-only --cap-drop ALL --user 65534</code> containers with hard CPU/RAM/timeout caps.
    </td>
    <td width="50%" valign="top">
      <h4>🖥️ Monaco IDE &amp; 4-Tab Terminal</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Multi-tab editor, breadcrumb bar, status bar, cross-file Search, keyboard shortcuts, and <strong>Terminal / Output / Problems (jump-to-line) / Debug Console</strong> tabs. <em>(No PTY shell yet.)</em>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>🎨 Dual Theme Customization</h4>
      <img src="https://img.shields.io/badge/Status-Implemented-22C58B?style=flat-square" alt="Implemented" /><br />
      Instant, persisted switching between <strong>Graphite Dark</strong> (<code>codesync-emerald</code>) and <strong>Ivory Light</strong> (<code>codesync-ivory-light</code>) without page reload.
    </td>
    <td width="50%" valign="top">
      <h4>🤖 AI Assistance (Prompt Builder)</h4>
      <img src="https://img.shields.io/badge/Status-Partial%20%2F%20Phase%206-F5B749?style=flat-square" alt="Partial" /><br />
      Context-aware Explain / Debug / Refactor / Unit Tests prompt builder reading your open file. Live backend-proxied LLM inference (zero browser keys) is planned for Phase 6.
    </td>
  </tr>
</table>

---

## 🏗️ System Architecture

```mermaid
flowchart TB
  subgraph Clients["Developer Browsers"]
    A["Developer A\nReact 19 + Monaco"]
    B["Developer B\nReact 19 + Monaco"]
  end

  subgraph Gateway["Backend Services (backend/server.js :3000)"]
    AUTH["Workspace Auth & Security\nscrypt · HMAC Tokens · Rate Limit"]
    YJS["Yjs WebSocket Gateway\n/<roomId>?token="]
    VOICE["WebRTC Voice Signaling\n/voice/<roomId>?token="]
    PROXY["Execution Proxy\nPOST /api/execute"]
  end

  subgraph Data["Persistence & Sandboxes"]
    DB[("MongoDB 8\ncodesync.workspaces")]
    DOC[("Shared Y.Doc\nY.Text · Files · Chat")]
    EXEC["Isolated Executor (:4000)\n7 Docker Sandboxes\n--network none · UID 65534"]
  end

  A <-->|"REST + WS"| Gateway
  B <-->|"REST + WS"| Gateway
  A <-.->|"P2P Audio Only (video: false)"| B

  AUTH --> DB
  YJS <--> DOC
  VOICE -.->|"SDP / ICE Relay"| A
  VOICE -.->|"SDP / ICE Relay"| B
  PROXY -->|"X-Executor-Token"| EXEC
```

> Deep-dive documentation: [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) · [CODE_EXECUTION_ARCHITECTURE.md](CODE_EXECUTION_ARCHITECTURE.md)

---

## 🔄 How It Works

```mermaid
flowchart LR
  L["Landing Page (/)"]
  LW["Launch Workspace →"]
  CR["Create Private Room\nName · Project · Password"]
  SR["Share Room ID & Link\n(Password Never in URL)"]
  JW["Join Workspace ↗"]
  EC["Enter Credentials\nRoom ID + Password"]
  VER["Server Verification\nscrypt + HMAC Token"]
  IDE["Collaborative Editor\nY.Text · Cursors · Voice · Run"]

  L --> LW --> CR --> SR --> IDE
  L --> JW --> EC --> VER --> IDE
```

---

## 🚀 Local Installation

### Prerequisites
- **Git** 2.x+, **Node.js** 20+, **npm** 10+
- **MongoDB** 6+ *(recommended — safely falls back to in-memory storage if offline)*
- **Docker Desktop** *(optional — required only for live code execution)*

### 1. Clone the Repository

```bash
git clone https://github.com/vikaskumar098/CodeSync-Cloud.git
cd CodeSync-Cloud
```

### 2. Install Dependencies

```bash
# Backend (Express 5, ws, y-websocket, mongodb, helmet, cors)
cd backend && npm ci

# Frontend (React 19, Vite 7, Monaco, Yjs, Three.js, Framer Motion)
cd ../frontend && npm ci
```

### 3. Configure Environment Variables

Use [`.env.example`](.env.example) (root/backend) and [`executor/.env.example`](executor/.env.example) (sandbox worker). **Never commit `.env` files.**

```text
PORT=3000
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000
MONGODB_URI=mongodb://127.0.0.1:27017/codesync
ROOM_TOKEN_SECRET=replace-with-64-char-random-secret
EXECUTOR_URL=http://127.0.0.1:4000
EXECUTOR_TOKEN=replace-with-shared-random-secret
```

### 4. Build Sandbox Images *(Optional — Live Code Execution)*

```powershell
# Windows PowerShell (with Docker Desktop running)
cd executor
.\build-sandboxes.ps1
```

### 5. Start the Application

```bash
# Terminal 1: Isolated Execution Worker (optional)
cd executor && npm start       # http://127.0.0.1:4000

# Terminal 2: Backend Server (connects to MongoDB if running)
cd backend && npm start        # http://localhost:3000

# Terminal 3: Frontend Dev Server (HMR + proxy to :3000)
cd frontend && npm run dev     # http://localhost:5173
```

Open **`http://localhost:5173`** (dev) or **`http://localhost:3000`** (production bundle served from `backend/public/`).

### 6. Run Tests, Lint & Build

```bash
cd backend && npm test         # 16 unit, security & WS integration tests
cd frontend && npm test        # 14 helper, diagnostic & password-strength tests
cd frontend && npm run lint    # ESLint (0 errors)
cd frontend && npm run build   # Vite production bundle
```

---

## 📁 Project Structure

```text
CodeSync-Cloud/
├── backend/
│   ├── server.js               # Express 5 HTTP/WS gateway, auth guards & static host
│   ├── workspaces.js           # Private rooms, scrypt hashing, HMAC tokens & MongoDB store
│   ├── voiceSignaling.js       # Room-isolated audio-only WebRTC signaling server
│   ├── execution.js            # Validated, rate-limited proxy to executor worker
│   ├── public/                 # Production SPA bundle served directly at :3000
│   └── test/server.test.js     # 16 unit + security + WS integration tests
├── executor/
│   ├── server.js               # Isolated Docker sandbox HTTP worker (:4000)
│   ├── languages.js            # JS/TS/Python/Java/C/C++/Go specs & limits
│   ├── build-sandboxes.ps1     # Builds 5 hardened non-root runtime images
│   ├── sandboxes/              # Dockerfiles + unified run.sh entrypoint
│   └── .env.example            # Worker environment template
├── frontend/
│   ├── src/App.jsx             # Routing, room token verification & Yjs lifecycle
│   ├── src/components/         # Landing, Modals, Dashboard, Editor, Terminal, Voice, Lock
│   ├── src/layouts/MainLayout.jsx
│   ├── src/styles/             # global.css (Dark + Ivory Light) & landing.css
│   └── src/utils/              # yjs.js, remoteCursors.js, voiceClient.js, storage.js, helpers.js
├── docs/
│   ├── assets/                 # codesync-banner.svg & codesync-footer.svg
│   ├── screenshots/            # 13 real live application screenshots
│   ├── architecture/           # system-architecture.md
│   └── guides/                 # installation.md, workspace-guide.md, collaboration-guide.md
├── Dockerfile                  # Hardened multi-stage image (non-root USER node)
├── docker-compose.yml          # Isolated app + executor internal network topology
├── .env.example                # Backend & frontend environment template
├── CHANGELOG.md                # Release history
├── SECURITY_AUDIT.md           # Dependency CVE & control tracker
└── FEATURE_ROADMAP.md          # Planned roadmap phases
```

---

## 🎉 Version 2.0 Changelog

- **UI & Landing Redesign:** Soft Lavender Glassmorphism & 3D Floating Hero with **Launch Workspace →** and **Join Workspace ↗** frosted-glass modal, plus full **Graphite Dark** and **Ivory Light** IDE themes.
- **Private Workspace System:** MongoDB-backed password-protected rooms (`scrypt` + `timingSafeEqual`), brute-force lockout (`429`), signed HMAC tokens, post-creation Invite Modal (no password in URL), and owner **Lock** tab with instant `4001` revocation.
- **Multiplayer Collaboration:** Character-level `Y.Text` CRDT sync, live named collaborator cursors & selection ranges, Follow Cursor mode, Team Chat, and audio-only WebRTC Voice Chat (fixed opaque floating panel rendering).
- **Secure Code Execution:** Standalone `executor/` worker with 5 hardened non-root Docker images supporting 7 languages + 4-tab Terminal (`Terminal`, `Output`, `Problems`, `Debug Console`).
- **Hardening & Fixes:** Fixed `Dockerfile` missing backend module copies (`execution.js`, `voiceSignaling.js`, `workspaces.js`), removed unsafe browser `eval()`, fixed Yjs seed-race bug, removed unused deps (`socket.io`, `y-socket.io`), and added 30 automated tests.
- **Documentation & Assets:** Added custom animated SVGs, 13 live screenshots, structured `docs/` guides, and `executor/.env.example`.

See the complete history in [CHANGELOG.md](CHANGELOG.md).

---

## 🗺️ Future Roadmap

- [x] Hardened WebSocket gateway (`Origin`, payload caps, idle room eviction) & zero browser `eval()`
- [x] Password-protected private workspaces (MongoDB + `scrypt` + HMAC tokens + owner revocation)
- [x] Character-level `Y.Text` sync, live named cursors & Follow Cursor mode
- [x] Audio-only WebRTC voice chat with VAD speaking indicators
- [x] Isolated 7-language Docker execution engine & 4-tab Terminal
- [x] Graphite Dark & Ivory Light themes + Soft Lavender 3D Landing Page
- [ ] Full email/password user accounts, GitHub OAuth & Org RBAC (Phase 3 / 8)
- [ ] Persistent Yjs document snapshots, nested folders & ZIP export (Phase 2)
- [ ] Live backend-proxied AI coding assistant (Phase 6)
- [ ] GitHub repository clone, diff, commit & pull request workflow (Phase 7)
- [ ] Interactive `xterm.js` PTY shell & SFU voice scaling (LiveKit)
- [ ] Production AWS Terraform, ACM HTTPS/`wss://`, Secrets Manager & GitHub Actions CI/CD (Phase 9–10)

---

## 🤝 Contributing

Contributions are welcome!

1. **Fork** this repository on GitHub.
2. **Clone** your fork: `git clone https://github.com/<your-username>/CodeSync-Cloud.git`
3. **Create a branch**: `git checkout -b feat/your-feature-name`
4. **Make changes** and verify checks pass (`npm test`, `npm run lint`, `npm run build`).
5. **Commit & push**, then open a **Pull Request** describing your changes and test results.

Please never commit `.env` files, secrets, or `node_modules`.

---

## 👨‍💻 Author

<div align="center">

### **Vikas Kumar**

Full Stack & Cloud Developer — Builder of **CodeSync-Cloud**

<a href="https://github.com/vikaskumar098">
  <img src="https://img.shields.io/badge/GitHub-vikaskumar098-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
</a>
&nbsp;
<a href="https://www.linkedin.com/in/vikas0905/">
  <img src="https://img.shields.io/badge/LinkedIn-vikas0905-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
</a>

</div>

---

<div align="center">

<!-- Custom Animated Footer Wave SVG -->
<img src="docs/assets/codesync-footer.svg" alt="CodeSync-Cloud Footer" width="100%" />

</div>
