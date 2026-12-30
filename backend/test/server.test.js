import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import WebSocket from "ws";
import http from "node:http";
import { createAppServer, extractRoomName, isOriginAllowed } from "../server.js";
import { createSlidingRateLimiter, validateExecutionRequest } from "../execution.js";
import { hashPassword, verifyPassword, validatePasswordStrength } from "../workspaces.js";
import { resolveJavaFilename } from "../../executor/languages.js";

const require = createRequire(import.meta.url);
const Y = require("yjs");
const syncProtocol = require("y-protocols/dist/sync.cjs");
const encoding = require("lib0/dist/encoding.cjs");
const decoding = require("lib0/dist/decoding.cjs");

async function createPrivateRoom(port, {
  workspaceName = "Test Workspace",
  projectName = "demo-proj",
  password = "Password123!",
  ownerUserId = "owner-1",
  ownerUsername = "Vikas",
} = {}) {
  const res = await fetch(`http://127.0.0.1:${port}/api/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workspaceName,
      projectName,
      password,
      confirmPassword: password,
      ownerUserId,
      ownerUsername,
    }),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function joinPrivateRoom(port, roomId, {
  password = "Password123!",
  userId = "collab-1",
  username = "Rahul",
  inviteCode,
} = {}) {
  const res = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password, userId, username, inviteCode }),
  });
  const data = await res.json();
  return { status: res.status, data };
}

function connectYClient(port, room, token = "", origin = "http://localhost:5173") {
  return new Promise((resolve, reject) => {
    const doc = new Y.Doc();
    const headers = origin ? { Origin: origin } : {};
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    const ws = new WebSocket(`ws://127.0.0.1:${port}/${room}${qs}`, { headers });
    ws.binaryType = "arraybuffer";

    ws.once("open", () => {
      const enc = encoding.createEncoder();
      encoding.writeVarUint(enc, 0);
      syncProtocol.writeSyncStep1(enc, doc);
      ws.send(encoding.toUint8Array(enc));
      resolve({ ws, doc });
    });

    ws.on("message", (data) => {
      const dec = decoding.createDecoder(new Uint8Array(data));
      const type = decoding.readVarUint(dec);
      if (type === 0) {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, 0);
        syncProtocol.readSyncMessage(dec, enc, doc, "server");
        if (encoding.length(enc) > 1) ws.send(encoding.toUint8Array(enc));
      }
    });

    doc.on("update", (update, originTag) => {
      if (originTag !== "server" && ws.readyState === WebSocket.OPEN) {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, 0);
        syncProtocol.writeUpdate(enc, update);
        ws.send(encoding.toUint8Array(enc));
      }
    });

    ws.once("error", reject);
  });
}

function connectVoiceClient(port, room, token = "", origin = "http://localhost:5173") {
  return new Promise((resolve, reject) => {
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    const ws = new WebSocket(`ws://127.0.0.1:${port}/voice/${room}${qs}`, {
      headers: { Origin: origin },
    });
    const msgs = [];
    ws.on("message", (d) => msgs.push(JSON.parse(d.toString())));
    ws.once("open", () => resolve({ ws, msgs }));
    ws.once("error", reject);
  });
}

function expectUpgradeRejection(port, pathPart, origin, token = "") {
  return new Promise((resolve) => {
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    const ws = new WebSocket(`ws://127.0.0.1:${port}/${pathPart}${qs}`, {
      headers: origin ? { Origin: origin } : {},
    });
    ws.once("unexpected-response", (_req, res) => {
      res.resume();
      resolve(res.statusCode);
    });
    ws.once("open", () => {
      ws.close();
      resolve(101);
    });
    ws.once("error", () => {});
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

describe("helper unit tests", () => {
  it("validates room names strictly", () => {
    assert.equal(extractRoomName("/monaco-demo?foo=1"), "monaco-demo");
    assert.equal(extractRoomName("/team_room-42"), "team_room-42");
    assert.equal(extractRoomName("/../etc/passwd"), null);
    assert.equal(extractRoomName("/"), null);
    assert.equal(extractRoomName("/" + "a".repeat(65)), null);
  });

  it("validates allowed origins and same-host", () => {
    const allowed = new Set(["http://localhost:5173"]);
    assert.equal(isOriginAllowed("http://localhost:5173", "localhost:3000", allowed), true);
    assert.equal(isOriginAllowed("https://app.example.com", "app.example.com", allowed), true);
    assert.equal(isOriginAllowed("https://evil.example", "app.example.com", allowed), false);
    assert.equal(isOriginAllowed(undefined, "app.example.com", allowed, false), false);
    assert.equal(isOriginAllowed(undefined, "app.example.com", allowed, true), true);
  });

  it("hashes and verifies workspace passwords using scrypt + timingSafeEqual", async () => {
    const hash = await hashPassword("SecurePass99!");
    assert.match(hash, /^scrypt\$16384\$8\$1\$/);
    assert.equal(await verifyPassword("SecurePass99!", hash), true);
    assert.equal(await verifyPassword("WrongPass99!", hash), false);
    assert.equal(validatePasswordStrength("short1").valid, false);
    assert.equal(validatePasswordStrength("allletters").valid, false);
    assert.equal(validatePasswordStrength("12345678").valid, false);
    assert.equal(validatePasswordStrength("GoodPass1").valid, true);
  });

  it("validates execution requests and Java class name resolution", () => {
    assert.equal(validateExecutionRequest({ language: "ruby", code: "puts 1", username: "Alice" }).status, 400);
    assert.equal(validateExecutionRequest({ language: "python", code: "   ", username: "Alice" }).status, 400);
    assert.equal(validateExecutionRequest({ language: "python", code: "print(1)", username: "" }).status, 401);
    assert.equal(
      validateExecutionRequest({ language: "python", code: "a".repeat(70 * 1024), username: "Alice" }).status,
      413
    );
    assert.equal(
      validateExecutionRequest({ language: "python", code: "print(1)", username: "Alice", roomId: "../bad" }).status,
      400
    );
    assert.equal(resolveJavaFilename("public class HelloWorld { }"), "HelloWorld.java");
    assert.equal(resolveJavaFilename("class Main {}"), "Main.java");
  });

  it("enforces sliding-window execution rate limits", () => {
    const check = createSlidingRateLimiter({ windowMs: 1000, maxRequests: 2 });
    assert.equal(check("u1").allowed, true);
    assert.equal(check("u1").allowed, true);
    const blocked = check("u1");
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);
  });
});

describe("Private Workspace Security (all 10 scenarios) & Integration Tests", () => {
  let serverObj;
  let port;

  before(async () => {
    serverObj = createAppServer({
      enableLogging: false,
      skipExecutorProbe: true,
      executorUrl: "http://127.0.0.1:1", // guaranteed unreachable
      idleTtlMs: 120,
      maxPayload: 64 * 1024,
      maxRooms: 20,
      maxConnsPerRoom: 6,
    });
    await new Promise((resolve) => {
      serverObj.httpServer.listen(0, "127.0.0.1", resolve);
    });
    port = serverObj.httpServer.address().port;
  });

  after(async () => {
    await serverObj.shutdown();
  });

  it("GET /health returns 200 JSON with security headers and no x-powered-by", async () => {
    const res = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:5173");
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.success, true);
  });

  it("GET /api/status reports private-workspace-password authMode and executionMode", async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.realtimeProtocol, "y-websocket");
    assert.equal(body.authMode, "private-workspace-password");
    assert.equal(body.databaseMode, "in-memory");
    assert.equal(body.executionMode, "sandbox-unavailable");
  });

  it("GET /api/execute/languages lists all 7 languages and reports unavailable cleanly", async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/execute/languages`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.dockerAvailable, false);
    assert.deepEqual(
      body.languages.map((l) => l.id),
      ["javascript", "typescript", "python", "java", "c", "cpp", "go"]
    );
    assert.ok(body.languages.every((l) => l.available === false));
  });

  it("POST /api/execute rejects unauthenticated requests, invalid input, and offline sandbox", async () => {
    const unauth = await fetch(`http://127.0.0.1:${port}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "python", code: "print(1)", username: "Fake", roomId: "nope" }),
    });
    assert.equal(unauth.status, 401);

    const { data: created } = await createPrivateRoom(port, { projectName: "exec-room" });
    const roomId = created.workspace.roomId;
    const token = created.accessToken;

    const badRes = await fetch(`http://127.0.0.1:${port}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ language: "bash", code: "ls", username: "Vikas", roomId }),
    });
    assert.equal(badRes.status, 400);

    const offlineRes = await fetch(`http://127.0.0.1:${port}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ language: "python", code: "print('hi')", username: "Vikas", roomId }),
    });
    assert.equal(offlineRes.status, 503);
    const body = await offlineRes.json();
    assert.equal(body.success, false);
    assert.equal(body.status, "unavailable");
  });

  it("POST /api/execute forwards token, binds verified username, and returns worker output", async () => {
    let seenToken = "";
    const fakeWorker = http.createServer((req, res) => {
      if (req.url === "/run") {
        seenToken = req.headers["x-executor-token"] || "";
        req.resume();
        req.on("end", () => {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              success: true,
              executionId: "exec-test-1",
              language: "python",
              status: "completed",
              compiled: true,
              stdout: "Hello CodeSync\n",
              stderr: "",
              exitCode: 0,
              durationMs: 42,
            })
          );
        });
      } else {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ dockerAvailable: true, languages: [] }));
      }
    });
    await new Promise((r) => fakeWorker.listen(0, "127.0.0.1", r));
    const workerPort = fakeWorker.address().port;

    const appObj = createAppServer({
      enableLogging: false,
      executorUrl: `http://127.0.0.1:${workerPort}`,
      executorToken: "secret-test-token",
    });
    await new Promise((r) => appObj.httpServer.listen(0, "127.0.0.1", r));
    const appPort = appObj.httpServer.address().port;

    try {
      const { data: created } = await createPrivateRoom(appPort, {
        projectName: "worker-demo",
        ownerUsername: "RealOwner",
      });
      const res = await fetch(`http://127.0.0.1:${appPort}/api/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${created.accessToken}`,
        },
        // Attempted username spoof must be overwritten by verified token username
        body: JSON.stringify({
          language: "python",
          code: "print('Hello CodeSync')",
          username: "SpoofedName",
          roomId: created.workspace.roomId,
        }),
      });
      assert.equal(res.status, 200);
      assert.equal(seenToken, "secret-test-token");
      const data = await res.json();
      assert.equal(data.stdout, "Hello CodeSync\n");
      assert.equal(data.executedBy, "RealOwner");
    } finally {
      await appObj.shutdown();
      await new Promise((r) => fakeWorker.close(r));
    }
  });

  it("Scenario 1-5: creates private workspace without leaking password/hash, shares safe link, enforces password & brute-force lockout", async () => {
    // Scenario 1: Owner creates password-protected workspace
    const { status, data } = await createPrivateRoom(port, {
      workspaceName: "Alpha Team",
      projectName: "alpha-api",
      password: "AlphaPassword1!",
      ownerUserId: "u-owner-alpha",
      ownerUsername: "Vikas",
    });
    assert.equal(status, 201);
    assert.equal(data.workspace.visibility, "PRIVATE");
    assert.equal(data.workspace.passwordHash, undefined);
    assert.equal(JSON.stringify(data).includes("AlphaPassword1!"), false);
    assert.equal(data.invitePath.includes("AlphaPassword1!"), false);

    const roomId = data.workspace.roomId;
    const inviteCode = data.workspace.inviteCode;

    // Scenario 2: Public info returns minimal metadata only (no passwordHash, no inviteCode, no members)
    const infoRes = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/info`);
    assert.equal(infoRes.status, 200);
    const infoJson = await infoRes.json();
    assert.equal(infoJson.workspace.visibility, "PRIVATE");
    assert.equal(infoJson.workspace.passwordHash, undefined);
    assert.equal(infoJson.workspace.inviteCode, undefined);
    assert.equal(infoJson.workspace.members, undefined);

    // Scenario 5: Missing password rejected (400)
    const missingPw = await joinPrivateRoom(port, roomId, { password: "", userId: "u-rahul", username: "Rahul" });
    assert.equal(missingPw.status, 400);

    // Scenario 4: Wrong password rejected (401)
    const wrongPw = await joinPrivateRoom(port, roomId, { password: "WrongPassword9", userId: "u-rahul", username: "Rahul" });
    assert.equal(wrongPw.status, 401);

    // Invalid workspace ID rejected (404)
    const invalidRoom = await joinPrivateRoom(port, "nonexistent-room-99", { password: "AlphaPassword1!", userId: "u-rahul", username: "Rahul" });
    assert.equal(invalidRoom.status, 404);

    // Scenario 3: Authorized user joins successfully using invite link code + password
    const okJoin = await joinPrivateRoom(port, roomId, {
      password: "AlphaPassword1!",
      userId: "u-rahul",
      username: "Rahul",
      inviteCode,
    });
    assert.equal(okJoin.status, 200);
    assert.equal(okJoin.data.role, "collaborator");
    assert.equal(okJoin.data.workspace.passwordHash, undefined);
    assert.ok(okJoin.data.accessToken);

    // Brute-force lockout after 5 consecutive failures -> 429
    let lastStatus = 0;
    for (let i = 0; i < 5; i += 1) {
      const attempt = await joinPrivateRoom(port, roomId, {
        password: `BadAttempt${i}`,
        userId: "u-attacker",
        username: "Attacker",
      });
      lastStatus = attempt.status;
    }
    assert.equal(lastStatus, 429);
  });

  it("Scenario 6: rejects unauthorized direct Yjs and Voice WebSocket upgrades", async () => {
    const { data } = await createPrivateRoom(port, { projectName: "ws-guard" });
    const roomId = data.workspace.roomId;

    // Untrusted origin & invalid room name
    assert.equal(await expectUpgradeRejection(port, roomId, "https://evil.example", data.accessToken), 403);
    assert.equal(await expectUpgradeRejection(port, roomId, undefined, data.accessToken), 403);
    assert.equal(await expectUpgradeRejection(port, "bad/room", "http://localhost:5173", data.accessToken), 400);

    // Missing or forged token on Yjs & Voice sockets -> 401
    assert.equal(await expectUpgradeRejection(port, roomId, "http://localhost:5173", ""), 401);
    assert.equal(await expectUpgradeRejection(port, roomId, "http://localhost:5173", "forged.token"), 401);
    assert.equal(await expectUpgradeRejection(port, `voice/${roomId}`, "http://localhost:5173", ""), 401);
    assert.equal(await expectUpgradeRejection(port, `voice/${roomId}`, "http://localhost:5173", "forged.token"), 401);
    assert.equal(await expectUpgradeRejection(port, "unknown-room-42", "http://localhost:5173", data.accessToken), 404);
  });

  it("Scenario 7, 8, 9: password reset disconnects peers & invalidates old invite/token; removing collaborator blocks reconnect", async () => {
    const { data: created } = await createPrivateRoom(port, {
      projectName: "owner-controls",
      password: "InitialPassword1!",
      ownerUserId: "u-owner-c",
      ownerUsername: "Vikas",
    });
    const roomId = created.workspace.roomId;
    const ownerToken = created.accessToken;
    const oldInvite = created.workspace.inviteCode;

    const rahulJoin = await joinPrivateRoom(port, roomId, {
      password: "InitialPassword1!",
      userId: "u-rahul-c",
      username: "Rahul",
    });
    const rahulToken = rahulJoin.data.accessToken;

    // Non-owner cannot change password or remove members
    const forbiddenPw = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/security/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${rahulToken}` },
      body: JSON.stringify({ newPassword: "HijackedPassword1!", confirmPassword: "HijackedPassword1!" }),
    });
    assert.equal(forbiddenPw.status, 403);

    // Connect both owner and Rahul to Yjs & Voice
    const ownerY = await connectYClient(port, roomId, ownerToken);
    const rahulY = await connectYClient(port, roomId, rahulToken);
    const rahulV = await connectVoiceClient(port, roomId, rahulToken);
    await wait(80);

    const rahulYClosePromise = new Promise((resolve) => rahulY.ws.once("close", (code) => resolve(code)));
    const rahulVClosePromise = new Promise((resolve) => rahulV.ws.once("close", (code) => resolve(code)));

    // Scenario 7: Owner resets password -> Rahul immediately kicked (4001), old token & invite invalid
    const resetRes = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/security/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ newPassword: "RotatedPassword2!", confirmPassword: "RotatedPassword2!" }),
    });
    assert.equal(resetRes.status, 200);
    const resetData = await resetRes.json();
    const nextOwnerToken = resetData.accessToken;
    assert.notEqual(resetData.workspace.inviteCode, oldInvite);

    assert.equal(await rahulYClosePromise, 4001);
    assert.equal(await rahulVClosePromise, 4001);
    assert.equal(ownerY.ws.readyState, WebSocket.OPEN);

    // Old token rejected on WS & API; old invite code rejected even with new password
    assert.equal(await expectUpgradeRejection(port, roomId, "http://localhost:5173", rahulToken), 401);
    const staleInviteJoin = await joinPrivateRoom(port, roomId, {
      password: "RotatedPassword2!",
      userId: "u-rahul-c",
      username: "Rahul",
      inviteCode: oldInvite,
    });
    assert.equal(staleInviteJoin.status, 403);

    // Rahul rejoins with new password & new invite code
    const rahulRejoin = await joinPrivateRoom(port, roomId, {
      password: "RotatedPassword2!",
      userId: "u-rahul-c",
      username: "Rahul",
      inviteCode: resetData.workspace.inviteCode,
    });
    assert.equal(rahulRejoin.status, 200);
    const rahulNewToken = rahulRejoin.data.accessToken;
    const rahulY2 = await connectYClient(port, roomId, rahulNewToken);
    const rahulKickPromise = new Promise((resolve) => rahulY2.ws.once("close", (code) => resolve(code)));

    // Scenario 8: Owner removes Rahul -> immediate kick (4001)
    const kickRes = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/members/u-rahul-c`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${nextOwnerToken}` },
    });
    assert.equal(kickRes.status, 200);
    assert.equal(await rahulKickPromise, 4001);

    // Scenario 9: Removed collaborator cannot reconnect via WS OR re-join with valid password
    assert.equal(await expectUpgradeRejection(port, roomId, "http://localhost:5173", rahulNewToken), 403);
    assert.equal(await expectUpgradeRejection(port, `voice/${roomId}`, "http://localhost:5173", rahulNewToken), 403);
    const blockedRejoin = await joinPrivateRoom(port, roomId, {
      password: "RotatedPassword2!",
      userId: "u-rahul-c",
      username: "Rahul",
    });
    assert.equal(blockedRejoin.status, 403);

    // Owner closes workspace -> owner socket kicked too (4001) and closed room rejects new joins
    const ownerClosePromise = new Promise((resolve) => ownerY.ws.once("close", (code) => resolve(code)));
    const closeRes = await fetch(`http://127.0.0.1:${port}/api/workspaces/${roomId}/security/close`, {
      method: "POST",
      headers: { Authorization: `Bearer ${nextOwnerToken}` },
    });
    assert.equal(closeRes.status, 200);
    assert.equal(await ownerClosePromise, 4001);
    assert.equal(await expectUpgradeRejection(port, roomId, "http://localhost:5173", nextOwnerToken), 403);
  });

  it("Scenario 10: isolates rooms, syncs Y.Text CRDT/cursors/voice inside authorized rooms, blocks cross-room token reuse", async () => {
    const roomA = await createPrivateRoom(port, { projectName: "iso-a", password: "RoomAPass1!" });
    const roomB = await createPrivateRoom(port, { projectName: "iso-b", password: "RoomBPass1!" });
    const idA = roomA.data.workspace.roomId;
    const idB = roomB.data.workspace.roomId;

    // Cross-room token reuse MUST fail with 401
    assert.equal(await expectUpgradeRejection(port, idB, "http://localhost:5173", roomA.data.accessToken), 401);
    assert.equal(await expectUpgradeRejection(port, `voice/${idB}`, "http://localhost:5173", roomA.data.accessToken), 401);

    const rahulA = await joinPrivateRoom(port, idA, { password: "RoomAPass1!", userId: "u-rahul-iso", username: "Rahul" });

    const vikasY = await connectYClient(port, idA, roomA.data.accessToken);
    const rahulY = await connectYClient(port, idA, rahulA.data.accessToken);
    const otherY = await connectYClient(port, idB, roomB.data.accessToken);
    const vikasV = await connectVoiceClient(port, idA, roomA.data.accessToken);
    const rahulV = await connectVoiceClient(port, idA, rahulA.data.accessToken);
    const otherV = await connectVoiceClient(port, idB, roomB.data.accessToken);

    await wait(120);

    // Concurrent Y.Text CRDT edits + relative cursor tracking
    const vikasText = new Y.Text();
    vikasText.insert(0, "function sum(a, b) {\n  return a + b;\n}\n");
    vikasY.doc.getMap("fileTexts").set("index.js", vikasText);
    await wait(150);
    const rahulText = rahulY.doc.getMap("fileTexts").get("index.js");
    assert.ok(rahulText instanceof Y.Text);
    assert.equal(otherY.doc.getMap("fileTexts").get("index.js"), undefined);

    const relCursorBefore = Y.createRelativePositionFromTypeIndex(rahulText, 23);
    vikasText.insert(0, "// Vikas header\n");
    rahulText.insert(rahulText.length, "console.log(sum(2, 3));\n");
    await wait(200);

    assert.equal(vikasY.doc.getMap("fileTexts").get("index.js").toString(), rahulY.doc.getMap("fileTexts").get("index.js").toString());
    assert.equal(Y.createAbsolutePositionFromRelativePosition(relCursorBefore, rahulY.doc).index, 23 + 16);

    // Voice signaling binds verified identity from token (even if client tries to spoof userId!)
    vikasV.ws.send(JSON.stringify({ type: "voice:join", userId: "spoofed-id", username: "Spoof", color: "#9B6DFF" }));
    await wait(80);
    rahulV.ws.send(JSON.stringify({ type: "voice:join", userId: "u-rahul-iso", username: "Rahul", color: "#22C58B" }));
    otherV.ws.send(JSON.stringify({ type: "voice:join", userId: "owner-1", username: "Other", color: "#3B9EFF" }));
    await wait(120);

    // Server must enforce verified userId "owner-1" instead of "spoofed-id"
    assert.ok(rahulV.msgs.some((m) => m.type === "voice:peers" && m.peers.some((p) => p.userId === "owner-1" && p.username === "Vikas")));
    assert.ok(otherV.msgs.every((m) => m.type !== "voice:peer-joined"));

    vikasV.ws.send(JSON.stringify({ type: "voice:offer", targetUserId: "u-rahul-iso", sdp: { type: "offer", sdp: "v=0" } }));
    await wait(100);
    assert.ok(rahulV.msgs.some((m) => m.type === "voice:offer" && m.fromUserId === "owner-1"));
    assert.ok(otherV.msgs.every((m) => m.type !== "voice:offer"));

    vikasY.ws.close();
    rahulY.ws.close();
    otherY.ws.close();
    vikasV.ws.close();
    rahulV.ws.close();
    otherV.ws.close();
    await wait(250);
    assert.equal(serverObj.docs.has(idA), false);
    assert.equal(serverObj.docs.has(idB), false);
  });

  it("does not reflect disallowed CORS origins and preserves JSON 404 / HTML SPA fallback", async () => {
    const corsRes = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: "https://evil-attacker.example" },
    });
    assert.equal(corsRes.headers.get("access-control-allow-origin"), null);

    const apiRes = await fetch(`http://127.0.0.1:${port}/api/nonexistent`);
    assert.equal(apiRes.status, 404);
    assert.equal((await apiRes.json()).success, false);

    const spaRes = await fetch(`http://127.0.0.1:${port}/room/my-room`);
    assert.equal(spaRes.status, 200);
    assert.match(spaRes.headers.get("content-type") || "", /text\/html/);
  });

  it("closes connections that exceed maxPayload and survives malformed binary frames", async () => {
    const { data } = await createPrivateRoom(port, { projectName: "limits-room" });
    const { ws } = await connectYClient(port, data.workspace.roomId, data.accessToken);
    const closeCode = await new Promise((resolve) => {
      ws.once("close", (code) => resolve(code));
      ws.send(Buffer.alloc(128 * 1024, 1));
    });
    assert.equal(closeCode, 1009);

    const { ws: ws2 } = await connectYClient(port, data.workspace.roomId, data.accessToken);
    const closed = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve("still-open"), 1000);
      ws2.once("close", (code) => {
        clearTimeout(timer);
        resolve(code);
      });
      for (let i = 0; i < 6; i += 1) {
        ws2.send(new Uint8Array([0, 255, 255, 255]));
      }
    });
    assert.equal(closed, 1003);
    await wait(200);
  });
});
