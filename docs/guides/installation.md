# Local Installation Guide — CodeSync-Cloud v2.0

## Prerequisites

- **Git** 2.x+
- **Node.js** 20+ (tested on Node `v24.22.1`) and **npm** 10+
- **MongoDB** 6+ *(recommended for persistent private workspaces; automatically falls back to in-memory storage if unreachable)*
- **Docker Desktop** *(required only for live multi-language code execution via `executor/`)*

## 1. Clone the Repository

```bash
git clone https://github.com/vikaskumar098/CodeSync-Cloud.git
cd CodeSync-Cloud
```

## 2. Configure Environment Variables

Copy values from [`.env.example`](../../.env.example) (and [`executor/.env.example`](../../executor/.env.example) if running the sandbox worker). **Never commit real `.env` files.**

Key backend variables:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Express + WebSocket bind address |
| `ALLOWED_ORIGINS` | localhost `5173` & `3000` | Comma-separated CORS & WS Origin allowlist |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/codesync` | MongoDB connection string for private workspaces |
| `ROOM_TOKEN_SECRET` | random per boot | Set a 64-char secret so tokens survive server restarts |
| `EXECUTOR_URL` | `http://127.0.0.1:4000` | Internal URL of `executor/server.js` |
| `EXECUTOR_TOKEN` | `""` | Shared secret sent as `X-Executor-Token` |

## 3. Install Dependencies

```bash
# Backend
cd backend
npm ci

# Frontend
cd ../frontend
npm ci
```

## 4. Build Sandbox Images (Optional — For Code Execution)

With Docker Desktop running:

```powershell
# Windows PowerShell
cd executor
.\build-sandboxes.ps1
```

This builds the 5 non-root runtime images: `node-ts`, `python`, `java`, `c-cpp`, and `go`.

## 5. Run Locally

Open 2 terminals (or 3 if enabling live Docker execution):

```bash
# Terminal 1: Execution Worker (optional, requires Docker Desktop)
cd executor
npm start
# Listening on http://127.0.0.1:4000

# Terminal 2: Backend Server (connects to MongoDB if running)
cd backend
npm start
# Listening on http://0.0.0.0:3000

# Terminal 3: Frontend Dev Server (HMR + proxy to :3000)
cd frontend
npm run dev
# Open http://localhost:5173
```

Alternatively, serve the pre-built SPA directly from `http://localhost:3000` after running `npm run build` in `frontend/` and copying `dist/` into `backend/public/`.

## 6. Docker Compose (Local Multi-Service)

```bash
docker compose up --build
```

> `app` runs on `:3000` with **no Docker socket mount**. `executor` is isolated on the `internal: true` bridge network.

## 7. Run Automated Checks

```bash
cd backend && npm test       # 16 unit + security + WS integration tests
cd frontend && npm test      # 14 helper, diagnostic & password-strength tests
cd frontend && npm run lint  # ESLint check
cd frontend && npm run build # Vite production bundle
```

## Troubleshooting

- **MongoDB unavailable message:** Backend safely falls back to in-memory storage. Start MongoDB (`net start MongoDB` on Windows) or set `MONGODB_URI`.
- **Execution returns `503`:** Start Docker Desktop, build the sandbox images, and run `node executor/server.js`.
- **WebSocket rejected with `403`:** Ensure your browser origin is listed in `ALLOWED_ORIGINS`.
