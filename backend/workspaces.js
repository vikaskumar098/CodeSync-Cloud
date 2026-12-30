import crypto from "crypto";
import { MongoClient } from "mongodb";

const ROOM_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_USER_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

const DEFAULT_TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16);
    crypto.scrypt(
      password,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, derived) => {
        if (err) return reject(err);
        resolve(
          `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64")}$${derived.toString("base64")}`
        );
      }
    );
  });
}

export function verifyPassword(password, storedHash) {
  return new Promise((resolve) => {
    if (typeof password !== "string" || typeof storedHash !== "string") {
      return resolve(false);
    }
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return resolve(false);

    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");
    if (!salt.length || !expected.length) return resolve(false);

    crypto.scrypt(password, salt, expected.length, { N: n, r, p }, (err, derived) => {
      if (err || derived.length !== expected.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derived, expected));
    });
  });
}

export function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters long." };
  }
  if (password.length > 128) {
    return { valid: false, error: "Password must be 128 characters or fewer." };
  }
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  if (!hasLetter || !hasNumber) {
    return { valid: false, error: "Password must include at least one letter and one number." };
  }
  return { valid: true };
}

function generateInviteCode() {
  return crypto.randomBytes(6).toString("hex").toUpperCase();
}

export function generateUniqueRoomId(name = "") {
  const base = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const suffix = crypto.randomBytes(4).toString("hex");
  return base ? `${base}-${suffix}` : `ws-${suffix}`;
}

export function signRoomToken(payload, secret, ttlMs = DEFAULT_TOKEN_TTL_MS) {
  const body = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyRoomToken(token, secret) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!data || typeof data.roomId !== "string" || typeof data.userId !== "string") return null;
    if (typeof data.exp !== "number" || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = String(req.headers.authorization || "");
  if (auth.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  const headerToken = req.headers["x-room-token"];
  if (typeof headerToken === "string" && headerToken.trim()) {
    return headerToken.trim();
  }
  return "";
}

export function extractWsToken(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    return parsed.searchParams.get("token") || "";
  } catch {
    return "";
  }
}

// Never leak passwordHash or internal fields to API responses.
export function sanitizeWorkspace(doc, { includeMembers = false, onlineUserIds = new Set() } = {}) {
  const base = {
    roomId: doc.roomId,
    workspaceName: doc.workspaceName,
    projectName: doc.projectName,
    description: doc.description || "",
    visibility: "PRIVATE",
    ownerUserId: doc.ownerUserId,
    ownerUsername: doc.ownerUsername,
    inviteCode: doc.inviteCode,
    inviteVersion: doc.inviteVersion,
    closed: Boolean(doc.closed),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (includeMembers) {
    base.members = (doc.members || []).map((m) => ({
      userId: m.userId,
      username: m.username,
      role: m.role,
      joinedAt: m.joinedAt,
      lastSeenAt: m.lastSeenAt,
      online: onlineUserIds.has(m.userId),
    }));
    base.revokedCount = (doc.revokedUserIds || []).length;
  }

  return base;
}

/**
 * In-memory fallback store (used in unit tests or when MongoDB is unavailable).
 */
export function createMemoryWorkspaceStore() {
  const map = new Map();
  return {
    type: "memory",
    async init() {},
    async close() {},
    async getByRoomId(roomId) {
      const doc = map.get(roomId);
      return doc ? structuredClone(doc) : null;
    },
    async create(doc) {
      if (map.has(doc.roomId)) throw new Error("DUPLICATE_ROOM");
      map.set(doc.roomId, structuredClone(doc));
      return structuredClone(doc);
    },
    async save(doc) {
      map.set(doc.roomId, structuredClone(doc));
      return structuredClone(doc);
    },
    async count() {
      return map.size;
    },
  };
}

/**
 * Persistent MongoDB store (`workspaces` collection with unique index on `roomId`).
 */
export async function createMongoWorkspaceStore(mongoUri) {
  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 3000 });
  await client.connect();
  const dbName = new URL(mongoUri).pathname.replace(/^\//, "") || "codesync";
  const db = client.db(dbName);
  const collection = db.collection("workspaces");
  await collection.createIndex({ roomId: 1 }, { unique: true });

  return {
    type: "mongodb",
    async init() {},
    async close() {
      await client.close();
    },
    async getByRoomId(roomId) {
      const doc = await collection.findOne({ roomId }, { projection: { _id: 0 } });
      return doc || null;
    },
    async create(doc) {
      try {
        await collection.insertOne(structuredClone(doc));
        return structuredClone(doc);
      } catch (err) {
        if (err?.code === 11000) throw new Error("DUPLICATE_ROOM");
        throw err;
      }
    },
    async save(doc) {
      await collection.replaceOne({ roomId: doc.roomId }, structuredClone(doc));
      return structuredClone(doc);
    },
    async count() {
      return collection.countDocuments();
    },
  };
}

export function createWorkspaceService({
  store,
  tokenSecret,
  onRevokeUser,
  onCloseRoom,
  onResetPassword,
  getOnlineUserIds = () => new Set(),
  enableLogging = process.env.NODE_ENV !== "test",
} = {}) {
  const secret =
    tokenSecret ||
    process.env.ROOM_TOKEN_SECRET ||
    crypto.randomBytes(32).toString("hex");

  const activeStore = store || createMemoryWorkspaceStore();

  // Brute-force guard: max 5 failed password attempts per 15 min per IP+room (sliding window, auto-expires).
  const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
  const LOCKOUT_MAX_ATTEMPTS = 5;
  const failedAttempts = new Map();

  function getRecentFailures(key) {
    const cutoff = Date.now() - LOCKOUT_WINDOW_MS;
    const recent = (failedAttempts.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length > 0) {
      failedAttempts.set(key, recent);
    } else {
      failedAttempts.delete(key);
    }
    return recent;
  }

  function recordFailedAttempt(key) {
    const recent = getRecentFailures(key);
    recent.push(Date.now());
    failedAttempts.set(key, recent);
    if (failedAttempts.size > 2000) {
      const cutoff = Date.now() - LOCKOUT_WINDOW_MS;
      for (const [k, list] of failedAttempts.entries()) {
        if (list.every((ts) => ts <= cutoff)) failedAttempts.delete(k);
      }
    }
    if (recent.length >= LOCKOUT_MAX_ATTEMPTS) {
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + LOCKOUT_WINDOW_MS - Date.now()) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  function getLockoutRetryAfter(key) {
    const recent = getRecentFailures(key);
    if (recent.length >= LOCKOUT_MAX_ATTEMPTS) {
      return Math.max(1, Math.ceil((recent[0] + LOCKOUT_WINDOW_MS - Date.now()) / 1000));
    }
    return 0;
  }

  function clearFailures(key) {
    failedAttempts.delete(key);
  }

  async function authorizeRoomAccess({ roomId, token, requireOwner = false }) {
    if (!ROOM_NAME_REGEX.test(roomId || "")) {
      return { ok: false, status: 400, error: "Invalid workspace ID." };
    }
    if (!token) {
      return { ok: false, status: 401, error: "Valid workspace access token required." };
    }
    const payload = verifyRoomToken(token, secret);
    if (!payload) {
      return { ok: false, status: 401, error: "Valid workspace access token required." };
    }
    const ws = await activeStore.getByRoomId(roomId);
    if (!ws) {
      return { ok: false, status: 404, error: "Workspace not found." };
    }
    if (ws.closed) {
      return { ok: false, status: 403, error: "This workspace has been closed by its owner." };
    }
    if (payload.roomId !== roomId) {
      return { ok: false, status: 401, error: "Valid workspace access token required." };
    }
    if (payload.tv !== ws.tokenVersion) {
      return {
        ok: false,
        status: 401,
        error: "Workspace password was changed. Please sign in with the new password.",
      };
    }
    if ((ws.revokedUserIds || []).includes(payload.userId)) {
      return {
        ok: false,
        status: 403,
        error: "Your access to this workspace was revoked by its owner.",
      };
    }
    if (requireOwner && payload.userId !== ws.ownerUserId) {
      return {
        ok: false,
        status: 403,
        error: "Only the workspace owner can perform this action.",
      };
    }

    return { ok: true, workspace: ws, payload };
  }

  async function handleCreate(req, res) {
    const body = req.body || {};
    const workspaceName = String(body.workspaceName || "").trim().slice(0, 64);
    const projectName = String(body.projectName || workspaceName).trim().slice(0, 64);
    const description = String(body.description || "").trim().slice(0, 180);
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
    const ownerUserId = String(body.ownerUserId || "").trim();
    const ownerUsername = String(body.ownerUsername || "").trim().slice(0, 32);

    if (!workspaceName) {
      return res.status(400).json({ success: false, error: "Workspace name is required." });
    }
    if (!projectName) {
      return res.status(400).json({ success: false, error: "Project name is required." });
    }
    if (!SAFE_USER_ID_REGEX.test(ownerUserId) || !ownerUsername) {
      return res.status(400).json({ success: false, error: "Valid creator profile identity is required." });
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      return res.status(400).json({ success: false, error: pwCheck.error });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, error: "Passwords do not match." });
    }

    let roomId = generateUniqueRoomId(projectName || workspaceName);
    if (await activeStore.getByRoomId(roomId)) {
      roomId = generateUniqueRoomId(`${projectName}-${crypto.randomBytes(2).toString("hex")}`);
    }

    const passwordHash = await hashPassword(password);
    const now = Date.now();
    const doc = {
      roomId,
      workspaceName,
      projectName,
      description,
      visibility: "PRIVATE",
      passwordHash,
      ownerUserId,
      ownerUsername,
      tokenVersion: 1,
      inviteVersion: 1,
      inviteCode: generateInviteCode(),
      closed: false,
      members: [
        {
          userId: ownerUserId,
          username: ownerUsername,
          role: "owner",
          joinedAt: now,
          lastSeenAt: now,
        },
      ],
      revokedUserIds: [],
      createdAt: now,
      updatedAt: now,
    };

    await activeStore.create(doc);

    const accessToken = signRoomToken(
      { roomId, userId: ownerUserId, username: ownerUsername, role: "owner", tv: doc.tokenVersion },
      secret
    );

    if (enableLogging) {
      console.log(`[workspace] Created PRIVATE room=${roomId} owner=${ownerUsername} store=${activeStore.type}`);
    }

    return res.status(201).json({
      success: true,
      workspace: sanitizeWorkspace(doc, { includeMembers: true, onlineUserIds: new Set([ownerUserId]) }),
      accessToken,
      // Password is NEVER included in invitation URL or response payload!
      invitePath: `/room/${roomId}?invite=${doc.inviteCode}`,
    });
  }

  async function handlePublicInfo(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    if (!ROOM_NAME_REGEX.test(roomId)) {
      return res.status(400).json({ success: false, error: "Invalid workspace ID format." });
    }
    const ws = await activeStore.getByRoomId(roomId);
    if (!ws) {
      return res.status(404).json({ success: false, error: "Workspace not found." });
    }

    return res.status(200).json({
      success: true,
      workspace: {
        roomId: ws.roomId,
        workspaceName: ws.workspaceName,
        projectName: ws.projectName,
        visibility: "PRIVATE",
        closed: Boolean(ws.closed),
      },
    });
  }

  async function handleJoin(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    if (!ROOM_NAME_REGEX.test(roomId)) {
      return res.status(400).json({ success: false, error: "Invalid workspace ID format." });
    }

    const body = req.body || {};
    const password = typeof body.password === "string" ? body.password : "";
    const userId = String(body.userId || "").trim();
    const username = String(body.username || "").trim().slice(0, 32);
    const inviteCode = typeof body.inviteCode === "string" ? body.inviteCode.trim().toUpperCase() : "";

    if (!password) {
      return res.status(400).json({ success: false, error: "Workspace password is required." });
    }
    if (!SAFE_USER_ID_REGEX.test(userId) || !username) {
      return res.status(400).json({ success: false, error: "Valid user profile identity is required." });
    }

    const limitKey = `${req.ip || "local"}:${roomId}`;
    const ws = await activeStore.getByRoomId(roomId);
    if (!ws) {
      return res.status(404).json({ success: false, error: "Invalid workspace ID. Workspace not found." });
    }
    if (ws.closed) {
      return res.status(403).json({ success: false, error: "This workspace has been closed by its owner." });
    }
    const retryAfterSec = getLockoutRetryAfter(limitKey);
    if (retryAfterSec > 0) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: `Too many failed password attempts. Please try again in ${retryAfterSec}s.`,
      });
    }
    if ((ws.revokedUserIds || []).includes(userId)) {
      return res.status(403).json({
        success: false,
        error: "Your access to this workspace has been revoked by the owner.",
      });
    }
    if (inviteCode && inviteCode !== ws.inviteCode) {
      return res.status(403).json({
        success: false,
        error: "This invitation link is no longer valid. Ask the workspace owner for a fresh link.",
      });
    }

    const passwordOk = await verifyPassword(password, ws.passwordHash);
    if (!passwordOk) {
      const check = recordFailedAttempt(limitKey);
      if (!check.allowed) {
        res.setHeader("Retry-After", String(check.retryAfterSec));
        return res.status(429).json({
          success: false,
          error: `Too many failed attempts. Try again in ${check.retryAfterSec}s.`,
        });
      }
      return res.status(401).json({ success: false, error: "Incorrect workspace password." });
    }

    clearFailures(limitKey);

    const now = Date.now();
    const role = userId === ws.ownerUserId ? "owner" : "collaborator";
    const existingMember = (ws.members || []).find((m) => m.userId === userId);
    if (existingMember) {
      existingMember.username = username;
      existingMember.lastSeenAt = now;
    } else {
      ws.members = [
        ...(ws.members || []),
        { userId, username, role, joinedAt: now, lastSeenAt: now },
      ];
    }
    ws.updatedAt = now;
    await activeStore.save(ws);

    const accessToken = signRoomToken(
      { roomId, userId, username, role, tv: ws.tokenVersion },
      secret
    );

    if (enableLogging) {
      console.log(`[workspace] Authorized join room=${roomId} user=${username} role=${role}`);
    }

    return res.status(200).json({
      success: true,
      workspace: sanitizeWorkspace(ws, {
        includeMembers: true,
        onlineUserIds: getOnlineUserIds(roomId),
      }),
      accessToken,
      role,
    });
  }

  async function handleGetMembers(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    const token = extractBearerToken(req);
    const auth = await authorizeRoomAccess({ roomId, token });
    if (!auth.ok) {
      return res.status(auth.status).json({ success: false, error: auth.error });
    }

    return res.status(200).json({
      success: true,
      role: auth.payload.role,
      workspace: sanitizeWorkspace(auth.workspace, {
        includeMembers: true,
        onlineUserIds: getOnlineUserIds(roomId),
      }),
    });
  }

  async function handleChangePassword(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    const token = extractBearerToken(req);
    const auth = await authorizeRoomAccess({ roomId, token, requireOwner: true });
    if (!auth.ok) {
      return res.status(auth.status).json({ success: false, error: auth.error });
    }

    const { newPassword = "", confirmPassword = "" } = req.body || {};
    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return res.status(400).json({ success: false, error: pwCheck.error });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, error: "New passwords do not match." });
    }

    const ws = auth.workspace;
    ws.passwordHash = await hashPassword(newPassword);
    ws.tokenVersion += 1;
    ws.inviteVersion += 1;
    ws.inviteCode = generateInviteCode();
    ws.updatedAt = Date.now();
    await activeStore.save(ws);

    // Issue fresh owner token and immediately disconnect all other sockets.
    const nextOwnerToken = signRoomToken(
      {
        roomId,
        userId: ws.ownerUserId,
        username: ws.ownerUsername,
        role: "owner",
        tv: ws.tokenVersion,
      },
      secret
    );

    onResetPassword?.(roomId, ws.ownerUserId);

    if (enableLogging) {
      console.log(`[workspace] Password reset room=${roomId} tokenVersion=${ws.tokenVersion}`);
    }

    return res.status(200).json({
      success: true,
      workspace: sanitizeWorkspace(ws, {
        includeMembers: true,
        onlineUserIds: getOnlineUserIds(roomId),
      }),
      accessToken: nextOwnerToken,
      invitePath: `/room/${roomId}?invite=${ws.inviteCode}`,
    });
  }

  async function handleRegenerateInvite(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    const token = extractBearerToken(req);
    const auth = await authorizeRoomAccess({ roomId, token, requireOwner: true });
    if (!auth.ok) {
      return res.status(auth.status).json({ success: false, error: auth.error });
    }

    const ws = auth.workspace;
    ws.inviteVersion += 1;
    ws.inviteCode = generateInviteCode();
    ws.updatedAt = Date.now();
    await activeStore.save(ws);

    return res.status(200).json({
      success: true,
      workspace: sanitizeWorkspace(ws, {
        includeMembers: true,
        onlineUserIds: getOnlineUserIds(roomId),
      }),
      invitePath: `/room/${roomId}?invite=${ws.inviteCode}`,
    });
  }

  async function handleRemoveMember(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    const targetUserId = String(req.params.targetUserId || "").trim();
    const token = extractBearerToken(req);
    const auth = await authorizeRoomAccess({ roomId, token, requireOwner: true });
    if (!auth.ok) {
      return res.status(auth.status).json({ success: false, error: auth.error });
    }

    const ws = auth.workspace;
    if (targetUserId === ws.ownerUserId) {
      return res.status(400).json({ success: false, error: "Owner cannot be removed." });
    }

    ws.members = (ws.members || []).filter((m) => m.userId !== targetUserId);
    if (!ws.revokedUserIds.includes(targetUserId)) {
      ws.revokedUserIds.push(targetUserId);
    }
    ws.updatedAt = Date.now();
    await activeStore.save(ws);

    onRevokeUser?.(roomId, targetUserId);

    if (enableLogging) {
      console.log(`[workspace] Removed member room=${roomId} target=${targetUserId}`);
    }

    return res.status(200).json({
      success: true,
      workspace: sanitizeWorkspace(ws, {
        includeMembers: true,
        onlineUserIds: getOnlineUserIds(roomId),
      }),
    });
  }

  async function handleCloseWorkspace(req, res) {
    const roomId = String(req.params.roomId || "").trim();
    const token = extractBearerToken(req);
    const auth = await authorizeRoomAccess({ roomId, token, requireOwner: true });
    if (!auth.ok) {
      return res.status(auth.status).json({ success: false, error: auth.error });
    }

    const ws = auth.workspace;
    ws.closed = true;
    ws.tokenVersion += 1;
    ws.updatedAt = Date.now();
    await activeStore.save(ws);

    onCloseRoom?.(roomId);

    return res.status(200).json({
      success: true,
      workspace: sanitizeWorkspace(ws, {
        includeMembers: true,
        onlineUserIds: new Set(),
      }),
    });
  }

  return {
    store: activeStore,
    secret,
    authorizeRoomAccess,
    handleCreate,
    handlePublicInfo,
    handleJoin,
    handleGetMembers,
    handleChangePassword,
    handleRegenerateInvite,
    handleRemoveMember,
    handleCloseWorkspace,
  };
}
