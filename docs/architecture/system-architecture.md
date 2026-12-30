# System Architecture — CodeSync-Cloud v2.0

CodeSync-Cloud separates browser editing, real-time CRDT synchronization, private workspace authorization, persistence, and untrusted code execution into isolated trust boundaries.

## High-Level Topology

```text
Developer Browser (React 19 + Vite + Monaco Editor)
  │
  ├── HTTP / REST (JSON + Bearer room token) ──► Express 5 Gateway (backend/server.js :3000)
  │     ├── /api/workspaces/* (create, info, join, members, security)
  │     ├── /api/execute & /api/execute/languages
  │     └── /api/status, /health, /api/health
  │
  ├── WebSocket (Yjs CRDT + Awareness + Cursors) ──► ws /<roomId>?token=<hmac>
  │     └── Token verified before upgrade; Y.Text + Y.Map + Y.Array sync
  │
  └── WebSocket (Audio-Only WebRTC Signaling) ──► ws /voice/<roomId>?token=<hmac>
        └── Token verified before upgrade; SDP/ICE relay confined to roomId
        └── Peer-to-peer WebRTC audio streams (video: false; zero camera access)

Express 5 Gateway (backend/server.js)
  │
  ├── MongoDB (codesync.workspaces, unique index roomId_1)
  │     └── scrypt$16384$8$1 hashed passwords, ownerUserId, members[],
  │         revokedUserIds[], tokenVersion, inviteCode, closed
  │         (Graceful in-memory fallback if MONGODB_URI is unreachable)
  │
  └── Internal HTTP Proxy (X-Executor-Token) ──► Isolated Executor (executor/server.js :4000)
        └── Spawns ephemeral hardened Docker containers (no network, read-only rootfs,
            tmpfs /tmp, --cap-drop ALL, --user 65534:65534, CPU/RAM/PID/timeout caps)
            for JS, TS, Python, Java, C, C++, and Go.
```

## Trust Boundaries & Component Roles

| Component | Entry Point | Responsibility | Privileges |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | `frontend/src/` | Landing page (3D R3F + glassmorphism), private workspace modals, Monaco IDE, Yjs client, audio-only WebRTC mesh client, 4-tab terminal, Graphite Dark & Ivory Light themes. | Browser sandbox only; zero `eval()`, zero API secrets. |
| **Main Backend** | `backend/server.js` | Static SPA hosting, REST API, `Origin`-checked WebSocket upgrades, HMAC room token verification, MongoDB persistence, rate limiting, executor proxy. | **No Docker socket**, no host code execution. |
| **Workspace Auth** | `backend/workspaces.js` | `scrypt` password hashing, `timingSafeEqual`, sliding-window brute-force lockout (`5 / 15 min`), signed `2h` tokens, owner revocation callbacks (`4001`). | Reads/writes `codesync.workspaces` collection. |
| **Voice Signaling** | `backend/voiceSignaling.js` | Room-isolated WebRTC SDP/ICE relay, mute/speaking state broadcast, token-bound identity enforcement (max `8` peers/room). | No media storage; audio-only P2P. |
| **Execution Worker** | `executor/server.js` | Runs untrusted JS/TS/Python/Java/C/C++/Go inside disposable non-root Docker sandboxes and returns `stdout`, `stderr`, exit code, and timing. | Runs on internal-only network; Docker access strictly isolated here. |

## Production Target (AWS ECS Fargate — Not Yet Deployed)

- **Edge / TLS:** Route 53 + AWS ACM TLS certificate + Application Load Balancer (`HTTPS :443`, `wss://`, HTTP→HTTPS redirect, sticky sessions or Redis pub/sub for horizontal WebSocket scaling).
- **Compute:** ECS Fargate service for `app` (no Docker socket) in private subnets behind ALB.
- **Execution Pool:** Dedicated isolated VM/Firecracker/gVisor sandbox worker pool (do **not** mount `/var/run/docker.sock` inside multi-tenant ECS app tasks).
- **Data & Secrets:** Amazon DocumentDB or MongoDB Atlas, AWS Secrets Manager (`ROOM_TOKEN_SECRET`, `EXECUTOR_TOKEN`), CloudWatch Logs & alarms.

See also the root deep-dive docs: [CODE_EXECUTION_ARCHITECTURE.md](../../CODE_EXECUTION_ARCHITECTURE.md) and [SECURITY_AUDIT.md](../../SECURITY_AUDIT.md).
