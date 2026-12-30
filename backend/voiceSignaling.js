import { WebSocketServer } from "ws";

const VOICE_PATH_REGEX = /^\/voice\/([a-zA-Z0-9_-]{1,64})\/?(?:\?.*)?$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const ALLOWED_SIGNAL_TYPES = new Set(["voice:offer", "voice:answer", "voice:ice"]);
const MAX_VOICE_MSG_BYTES = 64 * 1024;
const PING_INTERVAL_MS = 25_000;

export function extractVoiceRoomName(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const match = rawUrl.match(VOICE_PATH_REGEX);
  return match ? match[1] : null;
}

function safeSend(ws, payload) {
  if (ws && ws.readyState === ws.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // ignore transient send errors
    }
  }
}

/**
 * Isolated WebRTC audio-only signaling hub attached on /voice/<roomId>.
 * Completely separate from Yjs document sync; never stores media or secrets.
 * Note: Mesh WebRTC works best up to ~6-8 concurrent speakers; for larger rooms
 * deploy an SFU such as LiveKit or mediasoup.
 */
export function createVoiceSignalingServer({
  maxPeersPerRoom = Number(process.env.MAX_VOICE_PEERS_PER_ROOM) || 8,
  enableLogging = process.env.NODE_ENV !== "test",
} = {}) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_VOICE_MSG_BYTES,
  });

  /** @type {Map<string, Map<string, { ws: any, userId: string, username: string, color: string, muted: boolean, speaking: boolean }>>} */
  const voiceRooms = new Map();
  /** @type {Map<string, Set<{ ws: any, userId: string }>>} */
  const voiceSockets = new Map();

  const trackSocket = (roomName, ws, userId) => {
    let set = voiceSockets.get(roomName);
    if (!set) {
      set = new Set();
      voiceSockets.set(roomName, set);
    }
    const entry = { ws, userId };
    set.add(entry);
    return entry;
  };

  const untrackSocket = (roomName, entry) => {
    const set = voiceSockets.get(roomName);
    if (!set) return;
    set.delete(entry);
    if (set.size === 0) voiceSockets.delete(roomName);
  };

  const serializePeer = (peer) => ({
    userId: peer.userId,
    username: peer.username,
    color: peer.color,
    muted: peer.muted,
    speaking: peer.speaking,
  });

  const getRoomPeers = (roomName) => voiceRooms.get(roomName);

  const broadcastToRoom = (roomName, payload, excludeUserId = null) => {
    const room = voiceRooms.get(roomName);
    if (!room) return;
    for (const peer of room.values()) {
      if (excludeUserId && peer.userId === excludeUserId) continue;
      safeSend(peer.ws, payload);
    }
  };

  const removePeer = (roomName, userId, socketRef = null) => {
    const room = voiceRooms.get(roomName);
    if (!room) return;
    const existing = room.get(userId);
    if (!existing) return;
    if (socketRef && existing.ws !== socketRef) return;
    room.delete(userId);
    if (room.size === 0) {
      voiceRooms.delete(roomName);
    } else {
      broadcastToRoom(roomName, {
        type: "voice:peer-left",
        roomId: roomName,
        userId,
      });
    }
    if (enableLogging) {
      console.log(`[voice] Left room=${roomName} user=${existing.username}`);
    }
  };

  wss.on("connection", (ws, _req, roomName, authIdentity = null) => {
    let joinedUserId = null;
    let alive = true;
    const verifiedUserId = authIdentity?.userId || null;
    const verifiedUsername = authIdentity?.username || null;
    const socketEntry = verifiedUserId ? trackSocket(roomName, ws, verifiedUserId) : null;

    const pingTimer = setInterval(() => {
      if (!alive) {
        ws.terminate();
        return;
      }
      alive = false;
      try {
        ws.ping();
      } catch {
        ws.terminate();
      }
    }, PING_INTERVAL_MS);
    pingTimer.unref?.();

    ws.on("pong", () => {
      alive = true;
    });

    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString("utf8"));
      } catch {
        safeSend(ws, { type: "voice:error", error: "Malformed signaling message." });
        return;
      }

      if (!msg || typeof msg.type !== "string") {
        return;
      }

      // Join voice channel (always bind to verified token identity when present)
      if (msg.type === "voice:join") {
        const userId = verifiedUserId || (typeof msg.userId === "string" ? msg.userId.trim() : "");
        const username =
          verifiedUsername || (typeof msg.username === "string" ? msg.username.trim().slice(0, 32) : "");
        const color =
          typeof msg.color === "string" && /^#[0-9a-f]{6}$/i.test(msg.color)
            ? msg.color
            : "#9B6DFF";

        if (!SAFE_ID_REGEX.test(userId) || !username) {
          safeSend(ws, { type: "voice:error", error: "Valid userId and username are required." });
          ws.close(1008, "Invalid identity");
          return;
        }

        let room = voiceRooms.get(roomName);
        if (!room) {
          room = new Map();
          voiceRooms.set(roomName, room);
        }

        // Replace stale connection for the same userId inside the same room
        const stale = room.get(userId);
        if (stale && stale.ws !== ws) {
          try {
            stale.ws.close(4000, "Replaced by new voice session");
          } catch {
            // ignore
          }
          room.delete(userId);
        }

        if (room.size >= maxPeersPerRoom) {
          safeSend(ws, {
            type: "voice:error",
            error: `Voice room limit (${maxPeersPerRoom}) reached. Use an SFU such as LiveKit for larger calls.`,
          });
          ws.close(1013, "Voice room full");
          return;
        }

        const peerRecord = {
          ws,
          userId,
          username,
          color,
          muted: Boolean(msg.muted),
          speaking: false,
        };

        const existingPeers = Array.from(room.values()).map(serializePeer);
        room.set(userId, peerRecord);
        joinedUserId = userId;

        safeSend(ws, {
          type: "voice:peers",
          roomId: roomName,
          peers: existingPeers,
          maxPeers: maxPeersPerRoom,
        });

        broadcastToRoom(
          roomName,
          {
            type: "voice:peer-joined",
            roomId: roomName,
            peer: serializePeer(peerRecord),
          },
          userId
        );

        if (enableLogging) {
          console.log(`[voice] Joined room=${roomName} user=${username} count=${room.size}`);
        }
        return;
      }

      if (!joinedUserId) {
        safeSend(ws, { type: "voice:error", error: "Must join voice room before signaling." });
        return;
      }

      if (msg.type === "voice:leave") {
        removePeer(roomName, joinedUserId, ws);
        joinedUserId = null;
        return;
      }

      if (msg.type === "voice:state") {
        const room = voiceRooms.get(roomName);
        const self = room?.get(joinedUserId);
        if (!self) return;
        if (typeof msg.muted === "boolean") self.muted = msg.muted;
        if (typeof msg.speaking === "boolean") self.speaking = self.muted ? false : msg.speaking;
        broadcastToRoom(roomName, {
          type: "voice:state",
          roomId: roomName,
          userId: joinedUserId,
          muted: self.muted,
          speaking: self.speaking,
        });
        return;
      }

      // Targeted WebRTC SDP/ICE relay strictly confined to the same room
      if (ALLOWED_SIGNAL_TYPES.has(msg.type)) {
        const targetId = typeof msg.targetUserId === "string" ? msg.targetUserId.trim() : "";
        const room = voiceRooms.get(roomName);
        const target = room?.get(targetId);
        if (!target || targetId === joinedUserId) return;

        safeSend(target.ws, {
          type: msg.type,
          roomId: roomName,
          fromUserId: joinedUserId,
          sdp: msg.sdp ?? undefined,
          candidate: msg.candidate ?? undefined,
        });
      }
    });

    ws.on("close", () => {
      clearInterval(pingTimer);
      if (socketEntry) untrackSocket(roomName, socketEntry);
      if (joinedUserId) {
        removePeer(roomName, joinedUserId, ws);
        joinedUserId = null;
      }
    });

    ws.on("error", () => {
      clearInterval(pingTimer);
      if (socketEntry) untrackSocket(roomName, socketEntry);
      if (joinedUserId) {
        removePeer(roomName, joinedUserId, ws);
        joinedUserId = null;
      }
    });
  });

  const disconnectUser = (roomName, targetUserId, code = 4001, reason = "Access revoked") => {
    const set = voiceSockets.get(roomName);
    if (set) {
      for (const entry of Array.from(set)) {
        if (entry.userId === targetUserId) {
          try {
            safeSend(entry.ws, { type: "voice:error", error: reason });
            entry.ws.close(code, reason);
          } catch {
            // ignore
          }
        }
      }
    }
    removePeer(roomName, targetUserId);
  };

  const disconnectRoom = (
    roomName,
    { exceptUserId = null, code = 4001, reason = "Workspace access invalidated" } = {}
  ) => {
    const set = voiceSockets.get(roomName);
    if (set) {
      for (const entry of Array.from(set)) {
        if (exceptUserId && entry.userId === exceptUserId) continue;
        try {
          safeSend(entry.ws, { type: "voice:error", error: reason });
          entry.ws.close(code, reason);
        } catch {
          // ignore
        }
      }
    }
    const room = voiceRooms.get(roomName);
    if (room) {
      for (const peer of Array.from(room.values())) {
        if (exceptUserId && peer.userId === exceptUserId) continue;
        try {
          safeSend(peer.ws, { type: "voice:error", error: reason });
          peer.ws.close(code, reason);
        } catch {
          // ignore
        }
        removePeer(roomName, peer.userId);
      }
    }
  };

  const getOnlineUserIds = (roomName) => {
    const ids = new Set();
    const room = voiceRooms.get(roomName);
    if (room) {
      for (const peer of room.values()) ids.add(peer.userId);
    }
    const set = voiceSockets.get(roomName);
    if (set) {
      for (const entry of set) {
        if (entry.userId) ids.add(entry.userId);
      }
    }
    return ids;
  };

  const getActiveVoiceStats = () => {
    let totalPeers = 0;
    for (const room of voiceRooms.values()) totalPeers += room.size;
    return { activeVoiceRooms: voiceRooms.size, activeVoicePeers: totalPeers };
  };

  const shutdown = () => {
    for (const client of wss.clients) {
      try {
        client.close(1001, "Server shutting down");
      } catch {
        // ignore
      }
    }
    voiceRooms.clear();
    voiceSockets.clear();
    wss.close();
  };

  return {
    wss,
    voiceRooms,
    getRoomPeers,
    getOnlineUserIds,
    disconnectUser,
    disconnectRoom,
    getActiveVoiceStats,
    shutdown,
  };
}
