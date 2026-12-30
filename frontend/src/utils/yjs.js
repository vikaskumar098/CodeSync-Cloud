import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { DEFAULT_ROOM_ID, sanitizeRoomId } from "./helpers";

export const DEFAULT_FILE_NAME = "index.js";

export const DEFAULT_FILE_CONTENT = `function sum(a, b) {
  return a + b;
}

console.log("Hello CodeSync:", sum(2, 3));
`;

export function resolveWsUrl() {
  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const configuredWsUrl = import.meta.env.VITE_WS_URL?.trim();
  if (configuredWsUrl) return configuredWsUrl;

  return isLocal
    ? "ws://localhost:3000"
    : `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}`;
}

export function resolveVoiceWsUrl(roomId, accessToken = "") {
  const base = resolveWsUrl().replace(/\/+$/, "");
  const query = accessToken ? `?token=${encodeURIComponent(accessToken)}` : "";
  return `${base}/voice/${encodeURIComponent(sanitizeRoomId(roomId))}${query}`;
}

/**
 * Ensures a shared character-level Y.Text exists for `fileName`.
 * Backward compatible with legacy rooms that stored plain strings in `yFiles`.
 */
export function ensureFileText(session, fileName) {
  let yText = session.yFileTexts.get(fileName);
  if (!(yText instanceof Y.Text)) {
    session.ydoc.transact(() => {
      yText = session.yFileTexts.get(fileName);
      if (!(yText instanceof Y.Text)) {
        yText = new Y.Text();
        const legacy = session.yFiles.get(fileName);
        if (typeof legacy === "string" && legacy.length > 0) {
          yText.insert(0, legacy);
        }
        session.yFileTexts.set(fileName, yText);
        if (!session.yFiles.has(fileName)) {
          session.yFiles.set(fileName, yText.toString());
        }
      }
    });
  }
  return yText;
}

export function getFileContent(session, fileName) {
  const yText = session.yFileTexts.get(fileName);
  if (yText instanceof Y.Text) return yText.toString();
  const legacy = session.yFiles.get(fileName);
  return typeof legacy === "string" ? legacy : "";
}

export function createFileAtomic(session, fileName, initialContent = "// New File\n") {
  session.ydoc.transact(() => {
    const yText = new Y.Text();
    if (initialContent) yText.insert(0, initialContent);
    session.yFileTexts.set(fileName, yText);
    session.yFiles.set(fileName, initialContent);
  });
}

export function renameFileAtomic(session, oldName, newName) {
  session.ydoc.transact(() => {
    const content = getFileContent(session, oldName);
    const nextText = new Y.Text();
    if (content) nextText.insert(0, content);
    session.yFileTexts.set(newName, nextText);
    session.yFiles.set(newName, content);
    session.yFileTexts.delete(oldName);
    session.yFiles.delete(oldName);
  });
}

export function deleteFileAtomic(session, fileName) {
  session.ydoc.transact(() => {
    session.yFileTexts.delete(fileName);
    session.yFiles.delete(fileName);
  });
}

export function getAllFileEntries(session) {
  const names = Array.from(session.yFiles.keys()).sort((a, b) => a.localeCompare(b));
  return names.map((file) => ({
    file,
    content: getFileContent(session, file),
  }));
}

/**
 * Creates an isolated Yjs room session that does NOT auto-connect and only
 * seeds the default file after initial server sync completes.
 * Requires a valid signed room `accessToken` for private workspace upgrades.
 */
export function createRoomSession(rawRoomId = DEFAULT_ROOM_ID, accessToken = "") {
  const roomId = sanitizeRoomId(rawRoomId);
  const wsUrl = resolveWsUrl();
  const ydoc = new Y.Doc();
  const yFiles = ydoc.getMap("files");
  const yFileTexts = ydoc.getMap("fileTexts");
  const yChat = ydoc.getArray("chat");
  const yActivity = ydoc.getArray("activity");

  const provider = new WebsocketProvider(wsUrl, roomId, ydoc, {
    connect: false,
    params: accessToken ? { token: accessToken } : {},
  });

  const session = {
    roomId,
    wsUrl,
    accessToken,
    ydoc,
    yFiles,
    yFileTexts,
    yChat,
    yActivity,
    provider,
  };

  let initialSeedChecked = false;
  const handleSync = (isSynced) => {
    if (!isSynced || initialSeedChecked) return;
    initialSeedChecked = true;
    if (yFiles.size === 0) {
      createFileAtomic(session, DEFAULT_FILE_NAME, DEFAULT_FILE_CONTENT);
    } else {
      // Ensure Y.Text exists for any legacy string files loaded from peer/storage
      for (const key of yFiles.keys()) {
        ensureFileText(session, key);
      }
    }
  };

  provider.on("sync", handleSync);

  session.destroy = () => {
    provider.off("sync", handleSync);
    provider.awareness.setLocalStateField("user", null);
    provider.awareness.setLocalStateField("cursor", null);
    provider.disconnect();
    provider.destroy();
    ydoc.destroy();
  };

  return session;
}
