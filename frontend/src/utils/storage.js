import {
  DEFAULT_ROOM_ID,
  clampFontSize,
  createMessageId,
  pickAvatarColor,
  sanitizeUsername,
  validateRoomId,
} from "./helpers";

const WORKSPACES_KEY = "codesync-workspaces-v1";
const PROFILE_KEY = "codesync-profile-v1";
const PREFS_KEY = "codesync-editor-prefs-v1";
const ROOM_TOKENS_KEY = "codesync-room-tokens-v1";

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function loadWorkspaces() {
  const stored = safeReadJson(WORKSPACES_KEY, null);
  if (Array.isArray(stored)) {
    return stored.filter((w) => w && validateRoomId(w.id).valid);
  }
  return [];
}

export function saveWorkspaces(list) {
  safeWriteJson(WORKSPACES_KEY, list);
}

export function upsertWorkspace(
  list,
  { id, name, projectName = "", description = "", role = "", visibility = "PRIVATE", inviteCode = "" }
) {
  const check = validateRoomId(id);
  if (!check.valid) return list;
  const now = Date.now();
  const cleanId = check.value;
  const existing = list.find((w) => w.id === cleanId);

  const next = existing
    ? list.map((w) =>
        w.id === cleanId
          ? {
              ...w,
              name: name?.trim() || w.name,
              projectName: projectName?.trim() || w.projectName || w.name,
              description: description !== "" ? description.trim() : w.description,
              role: role || w.role || "collaborator",
              visibility: visibility || w.visibility || "PRIVATE",
              inviteCode: inviteCode || w.inviteCode || "",
              lastOpenedAt: now,
            }
          : w
      )
    : [
        {
          id: cleanId,
          name: name?.trim() || cleanId,
          projectName: projectName?.trim() || name?.trim() || cleanId,
          description: description.trim() || "Password-protected private workspace.",
          role: role || "collaborator",
          visibility: visibility || "PRIVATE",
          inviteCode: inviteCode || "",
          createdAt: now,
          lastOpenedAt: now,
        },
        ...list,
      ];

  saveWorkspaces(next);
  return next;
}

export function removeWorkspace(list, id) {
  const next = list.filter((w) => w.id !== id);
  saveWorkspaces(next);
  return next;
}

// Room access tokens only (short-lived signed tokens; plaintext passwords are NEVER stored).
export function loadRoomTokens() {
  const stored = safeReadJson(ROOM_TOKENS_KEY, {});
  return stored && typeof stored === "object" ? stored : {};
}

export function getRoomToken(roomId) {
  if (!roomId) return null;
  const map = loadRoomTokens();
  const entry = map[roomId];
  if (!entry || typeof entry.token !== "string" || !entry.token) return null;
  return entry;
}

export function setRoomToken(roomId, data) {
  if (!roomId || !data?.token) return;
  const map = loadRoomTokens();
  map[roomId] = {
    token: data.token,
    role: data.role || "collaborator",
    workspaceName: data.workspaceName || roomId,
    projectName: data.projectName || data.workspaceName || roomId,
    inviteCode: data.inviteCode || "",
    savedAt: Date.now(),
  };
  safeWriteJson(ROOM_TOKENS_KEY, map);
}

export function clearRoomToken(roomId) {
  if (!roomId) return;
  const map = loadRoomTokens();
  if (roomId in map) {
    delete map[roomId];
    safeWriteJson(ROOM_TOKENS_KEY, map);
  }
}

export function loadProfile() {
  const stored = safeReadJson(PROFILE_KEY, {});
  const displayName = sanitizeUsername(stored.displayName || "");
  const userId =
    typeof stored.userId === "string" && /^[a-zA-Z0-9_-]{4,64}$/.test(stored.userId)
      ? stored.userId
      : `u-${createMessageId().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20)}`;

  const profile = {
    userId,
    displayName,
    role: typeof stored.role === "string" ? stored.role.trim().slice(0, 48) : "Full Stack Developer",
    bio: typeof stored.bio === "string" ? stored.bio.trim().slice(0, 180) : "",
    avatarColor:
      typeof stored.avatarColor === "string" && /^#[0-9a-f]{6}$/i.test(stored.avatarColor)
        ? stored.avatarColor
        : pickAvatarColor(userId),
  };

  if (!stored.userId) {
    safeWriteJson(PROFILE_KEY, profile);
  }
  return profile;
}

export function saveProfile(profile) {
  const existing = safeReadJson(PROFILE_KEY, {});
  const userId =
    typeof profile.userId === "string" && /^[a-zA-Z0-9_-]{4,64}$/.test(profile.userId)
      ? profile.userId
      : typeof existing.userId === "string" && /^[a-zA-Z0-9_-]{4,64}$/.test(existing.userId)
      ? existing.userId
      : `u-${createMessageId().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20)}`;

  const normalized = {
    userId,
    displayName: sanitizeUsername(profile.displayName || ""),
    role: (profile.role || "").trim().slice(0, 48),
    bio: (profile.bio || "").trim().slice(0, 180),
    avatarColor:
      profile.avatarColor && /^#[0-9a-f]{6}$/i.test(profile.avatarColor)
        ? profile.avatarColor
        : pickAvatarColor(userId),
  };
  safeWriteJson(PROFILE_KEY, normalized);
  return normalized;
}

export function loadEditorPrefs() {
  const stored = safeReadJson(PREFS_KEY, {});
  const legacyTheme = localStorage.getItem("editor-theme");
  const legacyFontSize = localStorage.getItem("editor-font-size");
  return {
    theme: (stored.theme || legacyTheme) === "light" ? "light" : "vs-dark",
    fontSize: clampFontSize(stored.fontSize ?? legacyFontSize ?? 15),
    wordWrap: Boolean(stored.wordWrap),
    minimap: Boolean(stored.minimap),
    lineNumbers: stored.lineNumbers !== false,
  };
}

export function saveEditorPrefs(prefs) {
  const normalized = {
    theme: prefs.theme === "light" ? "light" : "vs-dark",
    fontSize: clampFontSize(prefs.fontSize),
    wordWrap: Boolean(prefs.wordWrap),
    minimap: Boolean(prefs.minimap),
    lineNumbers: prefs.lineNumbers !== false,
  };
  safeWriteJson(PREFS_KEY, normalized);
  localStorage.setItem("editor-theme", normalized.theme);
  localStorage.setItem("editor-font-size", String(normalized.fontSize));
  return normalized;
}
