import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer } from "ws";
import { setupWSConnection, docs } from "y-websocket/bin/utils";
import { createExecutionRouter } from "./execution.js";
import { createVoiceSignalingServer, extractVoiceRoomName } from "./voiceSignaling.js";
import {
  createMemoryWorkspaceStore,
  createMongoWorkspaceStore,
  createWorkspaceService,
  extractBearerToken,
  extractWsToken,
} from "./workspaces.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOM_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function parseAllowedOrigins(raw) {
  if (!raw) {
    return new Set([
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]);
  }
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
  );
}

export function isOriginAllowed(origin, reqHost, allowedOrigins, allowNoOrigin = false) {
  if (!origin) {
    return allowNoOrigin;
  }
  if (allowedOrigins.has(origin)) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    if (reqHost && parsed.host === reqHost) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function extractRoomName(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const pathname = rawUrl.split("?")[0].replace(/^\/+/, "");
  if (!pathname || !ROOM_NAME_REGEX.test(pathname)) {
    return null;
  }
  return pathname;
}

function rejectUpgrade(socket, statusCode, reason) {
  if (!socket.destroyed) {
    socket.write(
      `HTTP/1.1 ${statusCode} ${reason}\r\n` +
        "Connection: close\r\n" +
        "Content-Type: text/plain\r\n\r\n" +
        `${reason}\r\n`
    );
    socket.destroy();
  }
}

export function createAppServer(options = {}) {
  const allowedOrigins = options.allowedOrigins ?? parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
  const allowNoOrigin =
    options.allowNoOrigin ?? process.env.ALLOW_NO_ORIGIN === "true";
  const maxPayload =
    options.maxPayload ?? (Number(process.env.MAX_WS_PAYLOAD_BYTES) || 1024 * 1024);
  const maxRooms = options.maxRooms ?? (Number(process.env.MAX_ROOMS) || 100);
  const maxConnsPerRoom =
    options.maxConnsPerRoom ?? (Number(process.env.MAX_CONNS_PER_ROOM) || 50);
  const idleTtlMs =
    options.idleTtlMs ?? (Number(process.env.ROOM_IDLE_TTL_MS) || 15 * 60 * 1000);
  const publicDir = options.publicDir ?? path.join(__dirname, "public");
  const enableLogging = options.enableLogging ?? process.env.NODE_ENV !== "test";

  const idleTimers = new Map();
  /** @type {Map<string, Set<{ ws: any, userId: string }>>} */
  const yjsRoomSockets = new Map();

  const trackYjsSocket = (roomName, ws, userId) => {
    let set = yjsRoomSockets.get(roomName);
    if (!set) {
      set = new Set();
      yjsRoomSockets.set(roomName, set);
    }
    const entry = { ws, userId };
    set.add(entry);
    return entry;
  };

  const untrackYjsSocket = (roomName, entry) => {
    const set = yjsRoomSockets.get(roomName);
    if (!set) return;
    set.delete(entry);
    if (set.size === 0) yjsRoomSockets.delete(roomName);
  };

  const disconnectYjsUser = (roomName, targetUserId, code = 4001, reason = "Access revoked") => {
    const set = yjsRoomSockets.get(roomName);
    if (!set) return;
    for (const entry of Array.from(set)) {
      if (entry.userId === targetUserId) {
        try {
          entry.ws.close(code, reason);
        } catch {
          // ignore
        }
      }
    }
  };

  const disconnectYjsRoom = (
    roomName,
    { exceptUserId = null, code = 4001, reason = "Workspace access invalidated" } = {}
  ) => {
    const set = yjsRoomSockets.get(roomName);
    if (!set) return;
    for (const entry of Array.from(set)) {
      if (exceptUserId && entry.userId === exceptUserId) continue;
      try {
        entry.ws.close(code, reason);
      } catch {
        // ignore
      }
    }
  };

  const clearIdleTimer = (roomName) => {
    const existing = idleTimers.get(roomName);
    if (existing) {
      clearTimeout(existing);
      idleTimers.delete(roomName);
    }
  };

  const scheduleIdleEviction = (roomName) => {
    clearIdleTimer(roomName);
    if (idleTtlMs <= 0) return;

    const timer = setTimeout(() => {
      idleTimers.delete(roomName);
      const doc = docs.get(roomName);
      if (doc && doc.conns.size === 0) {
        doc.destroy();
        docs.delete(roomName);
        if (enableLogging) {
          console.log(`[ws] Evicted idle room: ${roomName}`);
        }
      }
    }, idleTtlMs);
    timer.unref?.();
    idleTimers.set(roomName, timer);
  };

  const app = express();
  app.disable("x-powered-by");

  app.use(
    helmet({
      // Monaco Editor dynamically loads workers/styles from jsdelivr CDN in @monaco-editor/react.
      // Strict CSP with explicit worker/script bundling will be tightened in Phase 2/10.
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        return callback(null, false);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      credentials: true,
    })
  );

  app.use(express.json({ limit: "256kb" }));

  const healthHandler = (req, res) => {
    res.status(200).json({
      status: "ok",
      message: "ok",
      success: true,
      uptime: Math.floor(process.uptime()),
      activeRooms: docs.size,
    });
  };

  const execution = createExecutionRouter({
    executorUrl: options.executorUrl,
    executorToken: options.executorToken,
    enableLogging,
  });

  const voice = createVoiceSignalingServer({
    maxPeersPerRoom: options.maxVoicePeersPerRoom,
    enableLogging,
  });

  const getOnlineUserIds = (roomName) => {
    const ids = new Set(voice.getOnlineUserIds(roomName));
    const ySet = yjsRoomSockets.get(roomName);
    if (ySet) {
      for (const entry of ySet) {
        if (entry.userId) ids.add(entry.userId);
      }
    }
    return ids;
  };

  const workspaceService = createWorkspaceService({
    store: options.workspaceStore || createMemoryWorkspaceStore(),
    tokenSecret: options.roomTokenSecret,
    getOnlineUserIds,
    onRevokeUser: (roomId, targetUserId) => {
      disconnectYjsUser(roomId, targetUserId, 4001, "Access revoked by owner");
      voice.disconnectUser(roomId, targetUserId, 4001, "Access revoked by owner");
    },
    onResetPassword: (roomId, ownerUserId) => {
      disconnectYjsRoom(roomId, {
        exceptUserId: ownerUserId,
        code: 4001,
        reason: "Workspace password was changed",
      });
      voice.disconnectRoom(roomId, {
        exceptUserId: ownerUserId,
        code: 4001,
        reason: "Workspace password was changed",
      });
    },
    onCloseRoom: (roomId) => {
      disconnectYjsRoom(roomId, {
        code: 4001,
        reason: "Workspace was closed by owner",
      });
      voice.disconnectRoom(roomId, {
        code: 4001,
        reason: "Workspace was closed by owner",
      });
      scheduleIdleEviction(roomId);
    },
    enableLogging,
  });

  const requireWorkspaceToken = async (req, res, next) => {
    const roomId = typeof req.body?.roomId === "string" ? req.body.roomId.trim() : "";
    if (!roomId || roomId === "standalone") {
      return res.status(401).json({
        success: false,
        status: "unauthorized",
        error: "Valid private workspace session required to execute code.",
      });
    }
    const token = extractBearerToken(req);
    const auth = await workspaceService.authorizeRoomAccess({ roomId, token });
    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        status: "unauthorized",
        error: auth.error,
      });
    }
    req.workspaceAuth = auth;
    req.body = { ...req.body, username: auth.payload.username, roomId };
    return next();
  };

  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  // Private Workspace Management & Owner Security Routes
  app.post("/api/workspaces", workspaceService.handleCreate);
  app.get("/api/workspaces/:roomId/info", workspaceService.handlePublicInfo);
  app.post("/api/workspaces/:roomId/join", workspaceService.handleJoin);
  app.get("/api/workspaces/:roomId/members", workspaceService.handleGetMembers);
  app.post("/api/workspaces/:roomId/security/password", workspaceService.handleChangePassword);
  app.post(
    "/api/workspaces/:roomId/security/regenerate-invite",
    workspaceService.handleRegenerateInvite
  );
  app.delete("/api/workspaces/:roomId/members/:targetUserId", workspaceService.handleRemoveMember);
  app.post("/api/workspaces/:roomId/security/close", workspaceService.handleCloseWorkspace);

  app.get("/api/execute/languages", execution.handleLanguages);
  app.post("/api/execute", requireWorkspaceToken, execution.handleExecute);

  app.get("/api/status", async (req, res) => {
    const execHealth = options.skipExecutorProbe
      ? { reachable: false, dockerAvailable: false }
      : await execution.probeExecutor();
    const voiceStats = voice.getActiveVoiceStats();
    res.status(200).json({
      service: "CodeSync-Cloud",
      version: "2.5.0-private-workspaces",
      realtimeProtocol: "y-websocket",
      voiceProtocol: "webrtc-audio-signaling",
      authMode: "private-workspace-password",
      databaseMode: workspaceService.store.type === "mongodb" ? "mongodb" : "in-memory",
      executionMode: execHealth.dockerAvailable
        ? "isolated-docker-sandbox"
        : "sandbox-unavailable",
      executorReachable: execHealth.reachable,
      dockerAvailable: execHealth.dockerAvailable,
      aiMode: "disabled-pending-phase6",
      githubMode: "disabled-pending-phase7",
      activeRooms: docs.size,
      activeVoiceRooms: voiceStats.activeVoiceRooms,
      activeVoicePeers: voiceStats.activeVoicePeers,
      uptime: Math.floor(process.uptime()),
    });
  });

  app.use(express.static(publicDir));

  // Unknown API routes always return JSON 404 instead of SPA index.html
  app.use("/api", (req, res) => {
    res.status(404).json({
      success: false,
      error: "API endpoint not found",
    });
  });

  // Express 5 SPA fallback for client routes like /room/:roomId
  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(publicDir, "index.html"), (err) => {
      if (err) {
        res.status(404).json({
          success: false,
          error: "Frontend build not found. Run npm run build in frontend/.",
        });
      }
    });
  });

  const httpServer = createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload,
  });

  httpServer.on("upgrade", async (req, socket, head) => {
    const origin = req.headers.origin;
    if (!isOriginAllowed(origin, req.headers.host, allowedOrigins, allowNoOrigin)) {
      if (enableLogging) {
        console.warn(`[ws] Rejected origin: ${origin ?? "(none)"} host=${req.headers.host}`);
      }
      rejectUpgrade(socket, 403, "Forbidden Origin");
      return;
    }

    const token = extractWsToken(req.url);

    // Route dedicated WebRTC audio-only signaling channel: /voice/<roomId>
    const voiceRoomName = extractVoiceRoomName(req.url);
    if (voiceRoomName) {
      const auth = await workspaceService.authorizeRoomAccess({
        roomId: voiceRoomName,
        token,
      });
      if (socket.destroyed) return;
      if (!auth.ok) {
        if (enableLogging) {
          console.warn(`[voice] Rejected unauthorized upgrade room=${voiceRoomName} status=${auth.status}`);
        }
        const reason =
          auth.status === 404
            ? "Workspace Not Found"
            : auth.status === 403
            ? "Forbidden"
            : "Unauthorized";
        rejectUpgrade(socket, auth.status, reason);
        return;
      }
      voice.wss.handleUpgrade(req, socket, head, (ws) => {
        voice.wss.emit("connection", ws, req, voiceRoomName, auth.payload);
      });
      return;
    }

    const roomName = extractRoomName(req.url);
    if (!roomName) {
      rejectUpgrade(socket, 400, "Invalid Room Name");
      return;
    }

    const auth = await workspaceService.authorizeRoomAccess({ roomId: roomName, token });
    if (socket.destroyed) return;
    if (!auth.ok) {
      if (enableLogging) {
        console.warn(`[ws] Rejected unauthorized upgrade room=${roomName} status=${auth.status}`);
      }
      const reason =
        auth.status === 404
          ? "Workspace Not Found"
          : auth.status === 403
          ? "Forbidden"
          : "Unauthorized";
      rejectUpgrade(socket, auth.status, reason);
      return;
    }

    const existingDoc = docs.get(roomName);
    if (!existingDoc && docs.size >= maxRooms) {
      rejectUpgrade(socket, 503, "Room Capacity Reached");
      return;
    }

    if (existingDoc && existingDoc.conns.size >= maxConnsPerRoom) {
      rejectUpgrade(socket, 429, "Room Full");
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req, roomName, auth.payload);
    });
  });

  wss.on("connection", (conn, req, roomName, authIdentity = null) => {
    const resolvedRoom = roomName ?? extractRoomName(req.url);
    if (!resolvedRoom) {
      conn.close(1008, "Invalid room name");
      return;
    }

    clearIdleTimer(resolvedRoom);
    const socketEntry = authIdentity?.userId
      ? trackYjsSocket(resolvedRoom, conn, authIdentity.userId)
      : null;

    if (enableLogging) {
      console.log(
        `[ws] Connected room=${resolvedRoom} user=${authIdentity?.username ?? "unknown"} origin=${req.headers.origin ?? "(none)"}`
      );
    }

    let protocolErrors = 0;
    conn.on("message", () => {
      // Track protocol stability; y-websocket handles sync decoding internally.
    });

    const docListener = () => {
      protocolErrors += 1;
      if (protocolErrors >= 5 && conn.readyState === conn.OPEN) {
        conn.close(1003, "Too many malformed frames");
      }
    };

    setupWSConnection(conn, req, { docName: resolvedRoom });

    const doc = docs.get(resolvedRoom);
    doc?.on("error", docListener);

    conn.on("close", () => {
      if (socketEntry) untrackYjsSocket(resolvedRoom, socketEntry);
      doc?.off("error", docListener);
      if (enableLogging) {
        console.log(`[ws] Disconnected room=${resolvedRoom}`);
      }
      const currentDoc = docs.get(resolvedRoom);
      if (currentDoc && currentDoc.conns.size === 0) {
        scheduleIdleEviction(resolvedRoom);
      }
    });

    conn.on("error", (err) => {
      if (enableLogging) {
        console.error(`[ws] Error room=${resolvedRoom}:`, err.message);
      }
    });
  });

  const shutdown = (timeoutMs = 5000) =>
    new Promise((resolve) => {
      for (const timer of idleTimers.values()) {
        clearTimeout(timer);
      }
      idleTimers.clear();

      for (const client of wss.clients) {
        try {
          client.close(1001, "Server shutting down");
        } catch {
          // ignore close errors during shutdown
        }
      }

      const forceTimer = setTimeout(() => {
        for (const client of wss.clients) {
          client.terminate();
        }
        resolve();
      }, timeoutMs);
      forceTimer.unref?.();

      voice.shutdown();
      yjsRoomSockets.clear();

      wss.close(() => {
        httpServer.close(async () => {
          clearTimeout(forceTimer);
          await workspaceService.store.close?.().catch(() => {});
          resolve();
        });
      });
    });

  return { app, httpServer, wss, voice, workspaceService, docs, shutdown };
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  (async () => {
    const port = Number(process.env.PORT) || 3000;
    const host = process.env.HOST || "0.0.0.0";
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/codesync";
    let workspaceStore;
    try {
      workspaceStore = await createMongoWorkspaceStore(mongoUri);
      console.log(`[db] Connected MongoDB workspace store (${workspaceStore.type})`);
    } catch (err) {
      console.warn(
        `[db] MongoDB unavailable (${err?.message || err}); falling back to in-memory workspace store.`
      );
      workspaceStore = createMemoryWorkspaceStore();
    }

    const { httpServer, shutdown } = createAppServer({ workspaceStore });

    httpServer.listen(port, host, () => {
      console.log(`CodeSync-Cloud server listening on http://${host}:${port}`);
    });

    const handleSignal = async (signal) => {
      console.log(`[server] Received ${signal}, shutting down gracefully...`);
      await shutdown();
      process.exit(0);
    };

    process.on("SIGTERM", () => handleSignal("SIGTERM"));
    process.on("SIGINT", () => handleSignal("SIGINT"));
  })();
}
