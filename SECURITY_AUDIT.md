# Security Audit — CodeSync-Cloud

**Last Updated:** December 31, 2026 (v2.5.0 — Private Workspace Security + Isolated Docker Execution)

---

## 1. Dependency Vulnerability Summary (`npm audit`)

| Package | Before Phase 1 | After Phase 1 | Notes |
| :--- | :--- | :--- | :--- |
| **`backend/`** | **7** (1 critical, 5 high, 1 moderate) | **0** | Removed unused `socket.io`; added `helmet` & `cors`; ran `npm audit fix`. |
| **`frontend/`** | **20** (2 critical, 12 high, 4 moderate, 2 low) | **2** (1 high, 1 moderate) | Removed unused `y-socket.io` (dropped native `leveldown`) & `@tailwindcss/vite`; patched `vite` to `7.3.8`. |

### Remaining Advisory in `frontend/`
- `dompurify <=3.4.18` (high) via `monaco-editor` (moderate) — `SAFE_FOR_TEMPLATES` bypass (`GHSA-qm7q-q8h9-jg8q`, `GHSA-hrxw-jjj6-2g2j`). Requires upstream `monaco-editor` / `dompurify` version bump (track in Phase 2).

---

## 2. Protections Implemented in Phase 1

| Control | Status | Implementation |
| :--- | :---: | :--- |
| Remove browser `eval()` XSS | **FIXED** | `frontend/src/App.jsx` disables direct client `eval()`; awaits Phase 5 isolated sandbox. |
| WebSocket Origin validation | **FIXED** | `backend/server.js` validates `Origin` against `ALLOWED_ORIGINS` + same-host (returns `403`). |
| WebSocket room validation | **FIXED** | Enforces `/^[a-zA-Z0-9_-]{1,64}$/` (returns `400`). |
| WebSocket payload & resource caps | **FIXED** | `maxPayload` (1 MiB default), `MAX_ROOMS`, `MAX_CONNS_PER_ROOM`, idle room TTL eviction. |
| Malformed WS frame handling | **FIXED** | Disconnects repeat offenders (`1003`) after 5 protocol errors. |
| HTTP security headers & CORS | **FIXED** | `helmet`, `x-powered-by` disabled, explicit `cors` origin allowlist, `256kb` JSON cap. |
| Secrets ignored by Git | **FIXED** | `.env`, `.env.*`, `!.env.example` added to `.gitignore`. |
| Non-root hardened Docker image | **FIXED** | `USER node`, `npm ci --omit=dev --omit=optional`, `NODE_ENV=production`, `HEALTHCHECK`. |
| Filename & input validation | **FIXED** | Blocks `..`, `/`, `\`, control chars, >100 chars; trims usernames & caps chat length. |

---

## 3. Remaining Open Security Risks (Targeted in Phases 2–10)

| Risk | Severity | Target Phase | Planned Mitigation |
| :--- | :---: | :---: | :--- |
| **Private workspace passwords (`scrypt`)** | **FIXED** | `backend/workspaces.js`: `crypto.scrypt` (`N=16384, r=8, p=1`), `timingSafeEqual`, zero plaintext/hash leakage in URLs, logs, or API responses. |
| **Brute-force join rate limiting** | **FIXED** | Sliding-window lockout (`5` failed attempts / `15 min` per `IP:roomId`, `429` + `Retry-After`). |
| **WebSocket & execution room auth** | **FIXED** | Yjs WS, Voice WS (`/voice/<roomId>`), and `POST /api/execute` verify HMAC-SHA256 room tokens (`tokenVersion`, `revokedUserIds`, `closed`). Token verified before room lookup to prevent enumeration. |
| **Owner revocation & password rotation** | **FIXED** | Immediate `4001` kick of Yjs + Voice sockets on member removal, password reset, or room close; identity spoofing blocked in voice signaling and code execution. |
| **Residual `monaco-editor` → `dompurify` advisory** | **OPEN** | Upgrade `monaco-editor` / `@monaco-editor/react` when patched release publishes. |
