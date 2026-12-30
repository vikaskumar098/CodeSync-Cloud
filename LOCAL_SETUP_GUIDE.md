# Local Setup Guide — CodeSync-Cloud (Windows)

This guide explains how to run **CodeSync-Cloud** locally on Windows based on the verified source code (no unnecessary external services required).

---

## 1. Prerequisites

| Tool | Verified Local Version | Minimum Recommended |
| :--- | :---: | :---: |
| **Node.js** | `v24.22.1` | Node.js `>= 20 LTS` (Dockerfile uses `node:20-alpine`) |
| **npm** | `11.19.1` | `>= 10` |
| **Git** | `2.56.0.windows.4` | Any modern version |
| **Docker Desktop** *(optional)* | `29.5.2` (CLI installed) | Only needed for container testing |

### Do You Need MongoDB or Redis?

**No.** Even if MongoDB is installed on your machine (v8.2.2 was detected locally), **the current CodeSync-Cloud codebase does not connect to MongoDB, PostgreSQL, or Redis.** All collaboration documents and chat messages live in backend Node.js memory via `y-websocket/bin/utils`.

> If you later add database persistence (Phase 3 of [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md)):
> - **Local MongoDB:** Start the Windows service (`net start MongoDB`) and set `MONGODB_URI=mongodb://127.0.0.1:27017/codesync`.
> - **Optional Yjs LevelDB persistence (already built into `y-websocket@1.5.0`):** Set `$env:YPERSISTENCE = ".\yjs-data"` before running `node server.js` (requires `y-leveldb`/`leveldown`, which is already installed transitively). Note this writes local files and is not suitable for multi-task cloud scaling.

---

## 2. Clone & Install Dependencies

Open **PowerShell** in your preferred folder:

```powershell
git clone https://github.com/vikaskumar098/CodeSync-Cloud.git
cd CodeSync-Cloud

# Install backend dependencies (deterministic lockfile install)
cd backend
npm ci

# Install frontend dependencies
cd ..\frontend
npm ci
```

> **Note:** During `npm ci`, you will see deprecation warnings for `leveldown@5.6.0` and `level*` packages. This is caused by `y-websocket@1.5.0` (backend) and unused `y-socket.io@1.1.3` (frontend). Installs still complete successfully.

---

## 3. Environment Variables

See [`.env.example`](.env.example) in the repository root.

- `backend/server.js` does **not** automatically load `.env` files (`dotenv` is not installed).
- Hardcoded defaults currently used by the app:
  - Backend port: `3000` (`backend/server.js:49`)
  - Frontend dev port: `5173` (Vite default)
  - WebSocket URL (when hostname is `localhost` or `127.0.0.1`): `ws://localhost:3000` (`frontend/src/utils/yjs.js:38-39`)
  - Room ID: `monaco-demo` (`frontend/src/utils/yjs.js:4`)
- **Security Tip:** Before creating any real `.env` file, add `.env` and `.env.*` (plus `!.env.example`) to `.gitignore` because the current `.gitignore` does **not** ignore `.env`!

---

## 4. Running Locally (Recommended Dev Mode)

Open **two PowerShell terminals**:

### Terminal 1 — Start Backend (`:3000`)

```powershell
cd CodeSync-Cloud\backend
node server.js
```

> **Important:** The backend now resolves `public/` relative to `backend/server.js`, so it works from any working directory. You can also run `npm run dev` (uses built-in `node --watch server.js` — no `nodemon` required).

Expected output:

```text
🚀 Server is running on port 3000
```

Verify health endpoint:

```powershell
curl.exe http://localhost:3000/health
# {"message":"ok","success":true}
```

### Terminal 2 — Start Frontend (`:5173`)

```powershell
cd CodeSync-Cloud\frontend
npm run dev
```

Expected output:

```text
VITE v7.3.3  ready in ... ms
➜  Local:   http://localhost:5173/
```

Open **two browser tabs** at `http://localhost:5173/`, enter different usernames (e.g., `Alice` and `Bob`), and click **Join Workspace**.

---

## 5. Running as a Single Production-Like Server (`:3000`)

> **Note:** `backend/public/` was rebuilt during Phase 1 hardening. Whenever you modify `frontend/`, rebuild and copy `dist/*` into `backend/public/` before testing single-server production serving:

```powershell
cd CodeSync-Cloud\frontend
npm run build

# Copy fresh build into backend/public (Windows PowerShell)
Remove-Item ..\backend\public\* -Recurse -Force
Copy-Item dist\* ..\backend\public\ -Recurse

cd ..\backend
node server.js
```

Then open `http://localhost:3000/`.

---

## 6. Isolated Code Execution & Docker Compose

*(Requires **Docker Desktop** running; live 7-language sandbox execution has not yet been executed on this machine while Docker Engine is stopped.)*

```powershell
# 1. Start Docker Desktop, then build the 5 hardened sandbox images
cd CodeSync-Cloud\executor
.\build-sandboxes.ps1

# 2. Start the isolated executor worker (Terminal 3)
$env:EXECUTOR_TOKEN = "local-dev-executor-token"
node server.js

# 3. Point backend at the executor worker (Terminal 1)
cd ..\backend
$env:EXECUTOR_URL = "http://127.0.0.1:4000"
$env:EXECUTOR_TOKEN = "local-dev-executor-token"
node server.js

# Or launch both app + executor via Docker Compose:
cd CodeSync-Cloud
docker compose up --build
```

See [CODE_EXECUTION_ARCHITECTURE.md](CODE_EXECUTION_ARCHITECTURE.md) for security controls, language limits, and API details.

Open `http://localhost:3000/`.

---

## 7. Tests, Build & Lint Checks

```powershell
# Backend (10 unit + HTTP/WS integration tests)
cd CodeSync-Cloud\backend
npm test

# Frontend (7 helper unit tests, ESLint 0 errors, Vite production build)
cd CodeSync-Cloud\frontend
npm test
npm run lint
npm run build
```

---

## 8. Common Troubleshooting on Windows

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `EADDRINUSE` on port `3000` | Another process already listens on `:3000` | Stop existing process or change port in `backend/server.js:49` (and `yjs.js:39`). |
| `npm run dev` in `backend/` stalls/fails offline | `nodemon` is not installed (`npx nodemon`) | Run `npm start` or `node server.js`. |
| `http://localhost:3000/` returns `{"message":"Hello World"}` | Backend started from repo root instead of `backend/` | `cd backend` before `node server.js`. |
| Collaborator's edit resets to default `index.js` | Seed race in `frontend/src/utils/yjs.js:12-22` | Known bug (50.5% probability); fix by waiting for initial WS `sync` event before seeding. |
| `Copy` Room ID fails on non-localhost HTTP | `navigator.clipboard` requires HTTPS/localhost | Use `http://localhost:5173` locally or add HTTPS + fallback in `Navbar.jsx`. |
| `Console` stops logging after running throwing code | `handleRunCode()` lacks `finally` around `console.log` restore | Refresh the browser tab (permanent fix documented in audit report). |
| CORS / localhost API issues | None currently — frontend makes zero REST calls | When adding REST APIs later, configure `cors` with `http://localhost:5173`. |
