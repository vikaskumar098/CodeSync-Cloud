# Project Architecture — CodeSync-Cloud

This document reflects the **actual, source-verified architecture** of `CodeSync-Cloud` (`main` @ `4b55b1f`), followed by the **recommended target architecture** for production scale.

---

## 1. Current Architecture (As-Built)

```mermaid
flowchart TB
    subgraph Clients["Connected Clients (Browsers)"]
        B1["Browser A - React 19 + Monaco Editor"]
        B2["Browser B - React 19 + Monaco Editor"]
    end

    subgraph AWS["AWS Cloud (Documented in README - No IaC in Repo)"]
        ALB["Application Load Balancer - HTTP :80"]
        subgraph ECS["ECS Fargate Service (Single Task Safe Only)"]
            CONT["Docker Container (node:20-alpine, root)"]
            HTTP["Express 5 HTTP Server (:3000)"]
            STATIC["Static Files: backend/public/"]
            HEALTH["GET /health"]
            WS["ws WebSocketServer (no origin/auth/maxPayload)"]
            YWS["y-websocket/bin/utils (docs Map in RAM)"]
        end
    end

    B1 -->|"HTTP + ws://host/monaco-demo"| ALB
    B2 -->|"HTTP + ws://host/monaco-demo"| ALB
    ALB --> CONT
    CONT --> HTTP
    HTTP --> STATIC
    HTTP --> HEALTH
    CONT --> WS
    WS --> YWS
```

### Key Architectural Facts

1. **Protocol reality:** Raw WebSockets (`ws`) carrying binary **Yjs sync/awareness frames** — *not* Socket.IO.
2. **No database layer:** All state lives in the `docs` JavaScript `Map` inside `backend/node_modules/y-websocket/bin/utils.js`. Every document persists only while the Node process runs, and is never evicted when clients leave.
3. **No horizontal scaling support:** A second ECS task holds a separate `docs` Map, so collaborators routed to different tasks cannot see each other's changes.
4. **No backend code execution:** The **Run** button executes JavaScript inside the user's browser tab via `eval(code)` (`frontend/src/App.jsx:291`).

---

## 2. Frontend Component Architecture

```mermaid
flowchart TD
    Main["main.jsx (StrictMode)"]
    App["App.jsx (username, theme, users, output, eval runner)"]
    Yjs["utils/yjs.js (singleton ydoc, yFiles, yChat, provider)"]
    Join["JoinScreen.jsx"]
    Layout["MainLayout.jsx (activeTab, activeFile, unreadMessages)"]
    Nav["Navbar.jsx (roomId copy, online count, Run)"]
    Side["Sidebar.jsx (files/users/chat/terminal/settings rail)"]
    Files["FileExplorer.jsx"]
    Users["UsersList.jsx"]
    Chat["ChatPanel.jsx"]
    Settings["SettingsPanel.jsx"]
    Editor["EditorPanel.jsx (Monaco)"]
    Term["TerminalPanel.jsx (read-only output)"]

    Main --> App
    App --> Yjs
    App -->|"!username"| Join
    App -->|"username set"| Layout
    Layout --> Nav
    Layout --> Side
    Layout -->|"activeTab = chat"| Chat
    Layout -->|"activeTab = settings"| Settings
    Layout -->|"other tabs"| Editor
    Layout -->|"other tabs"| Term
    Side -->|"activeTab = files"| Files
    Side -->|"activeTab = users"| Users
    Files --> Yjs
    Editor --> Yjs
    Chat --> Yjs
    Settings --> Yjs
```

---

## 3. Real-Time Collaboration Data Model & Sequence

### Yjs Shared Document (`ydoc`)

| Shared Type | Name | Current Schema | Known Issues |
| :--- | :--- | :--- | :--- |
| `Y.Map<string>` | `"files"` | `{ [filename]: fileContentString }` | Whole-file string overwrite (not CRDT text merging); seeded before sync (`50.5%` overwrite race) |
| `Y.Array<object>` | `"chat"` | `[{ id, username, text, time }]` | `Date.now()` IDs; untrimmed text; any user can delete/clear all messages |
| `Y.Text` | `"monaco"` | Unused | Exported in `yjs.js:25`, never referenced |
| Awareness | `"user"` | `{ username, color }` | Unauthenticated; spoofable; `color` missing `.padStart(6, "0")` (`6.28%` invalid hex) |

### Actual Connection & Edit Sequence

```mermaid
sequenceDiagram
    participant C1 as Client 1 (Browser)
    participant S as backend/server.js (y-websocket)
    participant C2 as Client 2 (Browser)

    Note over C1: Module load creates WebsocketProvider<br/>(auto-connects BEFORE username is entered!)
    C1->>C1: yFiles.set("index.js", defaultTemplate)
    C1->>S: WS Upgrade /monaco-demo (no auth/Origin check)
    S-->>C1: SyncStep1 (empty doc)
    C1->>S: Update (default index.js)
    C1->>S: Update (edited index.js)
    C1->>S: Awareness { username: "Alice", color }

    Note over C2: Module load seeds default index.js BEFORE sync!
    C2->>C2: yFiles.set("index.js", defaultTemplate)
    C2->>S: WS Upgrade /monaco-demo
    S-->>C2: SyncStep1 + Awareness
    C2->>S: Sync Update (default index.js)
    Note over C1,C2: Y.Map conflict: higher random clientID wins!<br/>~50.5% chance default overwrites Alice's edit.
```

---

## 4. Recommended Target Architecture (Production-Ready)

```mermaid
flowchart TB
    User["Developers (HTTPS / WSS)"]
    R53["Route 53 Custom Domain"]
    CF["CloudFront + S3 (Static React SPA)"]
    ALB["ALB (HTTPS :443, ACM TLS, HTTP->HTTPS)"]

    subgraph VPC["AWS VPC - Private Subnets"]
        subgraph ECS["ECS Fargate Cluster (Auto Scaled)"]
            API["API Service (Node/TS, Auth, REST, Projects)"]
            WS["Realtime Sync Service (Yjs + y-redis, wss)"]
        end
        REDIS["ElastiCache Redis (Pub/Sub + Rate Limits)"]
        RDS["RDS PostgreSQL (Users, Rooms, Snapshots, ACLs)"]
        S3DATA["S3 Bucket (Project Archives / Exports)"]
        EXEC["Isolated Code Execution Sandbox (Firecracker / Ephemeral Tasks, No Egress)"]
        AI["AI Proxy Service (Backend-Only API Key)"]
    end

    CW["CloudWatch Logs, Metrics & Alarms"]
    SM["Secrets Manager / SSM Parameter Store"]

    User --> R53
    R53 --> CF
    R53 --> ALB
    ALB --> API
    ALB --> WS
    API --> RDS
    API --> S3DATA
    API --> EXEC
    API --> AI
    WS --> REDIS
    WS --> RDS
    ECS --> CW
    ECS --> SM
```

### Why These Target Changes Matter

1. **Per-file `Y.Text` + `y-monaco`:** Enables true character-level CRDT merging, non-jumping cursors, and live collaborator carets/selections.
2. **Redis Pub/Sub (`y-redis`) + PostgreSQL:** Unlocks safe ECS Fargate horizontal scaling (>1 task) and durable persistence across deployments.
3. **Isolated Code Execution:** Completely removes `eval()` from browsers while ensuring untrusted code runs in ephemeral, network-isolated sandboxes with strict resource limits.
4. **CloudFront + S3 for SPA, ALB + ACM for API/WS:** Cuts Fargate load, enables HTTPS/`wss://` (fixing Clipboard API & MitM exposure), and removes stale `backend/public/` commits.
