export const DEFAULT_ROOM_ID = "monaco-demo";

export const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

// High-contrast unique collaborator cursor & avatar palette
export const AVATAR_PALETTE = [
  "#9B6DFF", // purple (e.g., Vikas)
  "#22C58B", // emerald (e.g., Rahul)
  "#3B9EFF", // blue (e.g., Aman)
  "#F472B6", // pink (e.g., Priya)
  "#F5B749", // amber
  "#2DD4BF", // teal
  "#FB7185", // rose
  "#818CF8", // indigo
];

export function searchWorkspaceEntries(entries = [], query = "") {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];
  const results = [];
  for (const { file, content } of entries) {
    const lines = String(content || "").split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const col = lines[i].toLowerCase().indexOf(q);
      if (col !== -1) {
        results.push({
          file,
          line: i + 1,
          column: col + 1,
          snippet: lines[i].trim().slice(0, 120),
        });
        if (results.length >= 60) return results;
      }
    }
  }
  return results;
}

export function sanitizeUsername(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 32);
}

export function sanitizeRoomId(raw) {
  if (typeof raw !== "string") return DEFAULT_ROOM_ID;
  const trimmed = raw.trim();
  return ROOM_ID_PATTERN.test(trimmed) ? trimmed : DEFAULT_ROOM_ID;
}

export function validateRoomId(raw) {
  if (typeof raw !== "string") {
    return { valid: false, error: "Room ID is required." };
  }
  const value = raw.trim();
  if (!value) {
    return { valid: false, error: "Room ID cannot be empty." };
  }
  if (!ROOM_ID_PATTERN.test(value)) {
    return {
      valid: false,
      error: "Use 1–64 letters, numbers, hyphens, or underscores only.",
    };
  }
  return { valid: true, value };
}

export function generateRoomSlug(name = "") {
  const base = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${suffix}` : `workspace-${suffix}`;
}

export function getRoomIdFromLocation(loc = window.location) {
  const params = new URLSearchParams(loc.search || "");
  const queryRoom = params.get("room");
  if (queryRoom && ROOM_ID_PATTERN.test(queryRoom.trim())) {
    return queryRoom.trim();
  }

  const match = (loc.pathname || "").match(/^\/room\/([a-zA-Z0-9_-]{1,64})\/?$/);
  if (match) {
    return match[1];
  }

  return DEFAULT_ROOM_ID;
}

export function buildWorkspaceSearch(username, roomId) {
  const params = new URLSearchParams();
  const cleanUser = sanitizeUsername(username);
  if (cleanUser) params.set("username", cleanUser);

  const cleanRoom = roomId ? roomId.trim() : "";
  if (cleanRoom && ROOM_ID_PATTERN.test(cleanRoom) && cleanRoom !== DEFAULT_ROOM_ID) {
    params.set("room", cleanRoom);
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function pickAvatarColor(seed = "") {
  const text = String(seed);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function validateFilename(rawName, existingNames = []) {
  if (typeof rawName !== "string") {
    return { valid: false, error: "File name is required." };
  }
  const name = rawName.trim();
  if (!name) {
    return { valid: false, error: "File name cannot be empty." };
  }
  if (name.length > 100) {
    return { valid: false, error: "File name must be 100 characters or fewer." };
  }
  if (name === "." || name === ".." || name.includes("..") || /[\\/]/.test(name)) {
    return { valid: false, error: "File name cannot contain path separators or '..'." };
  }
  if ([...name].some((ch) => ch.charCodeAt(0) < 32)) {
    return { valid: false, error: "File name contains invalid control characters." };
  }
  if (existingNames.includes(name)) {
    return { valid: false, error: "A file with that name already exists." };
  }
  return { valid: true, value: name };
}

export function getLanguageFromFilename(fileName = "") {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".js") || lower.endsWith(".mjs") || lower.endsWith(".cjs") || lower.endsWith(".jsx")) {
    return "javascript";
  }
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".cpp") || lower.endsWith(".cc") || lower.endsWith(".cxx") || lower.endsWith(".hpp")) {
    return "cpp";
  }
  if (lower.endsWith(".c") || lower.endsWith(".h")) return "c";
  if (lower.endsWith(".java")) return "java";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".md")) return "markdown";
  if (lower.endsWith(".sh")) return "shell";
  if (lower.endsWith(".yml") || lower.endsWith(".yaml")) return "yaml";
  if (lower.endsWith(".sql")) return "sql";
  return "plaintext";
}

export function createMessageId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clampFontSize(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 15;
  return Math.min(28, Math.max(12, Math.round(num)));
}

export function formatRelativeTime(timestamp) {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || ts <= 0) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export const EXECUTION_LANGUAGES = [
  { id: "javascript", label: "JavaScript", extension: ".js" },
  { id: "typescript", label: "TypeScript", extension: ".ts" },
  { id: "python", label: "Python", extension: ".py" },
  { id: "java", label: "Java", extension: ".java" },
  { id: "c", label: "C", extension: ".c" },
  { id: "cpp", label: "C++", extension: ".cpp" },
  { id: "go", label: "Go", extension: ".go" },
];

export function mapFileToExecutionLanguage(fileName = "") {
  const monaco = getLanguageFromFilename(fileName);
  if (EXECUTION_LANGUAGES.some((l) => l.id === monaco)) {
    return monaco;
  }
  return "javascript";
}

export function parseDiagnostics(stderr = "") {
  if (typeof stderr !== "string" || !stderr.trim()) return [];
  const diagnostics = [];
  const lines = stderr.split(/\r?\n/);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // GCC / G++ / Go: main.cpp:5:5: error: ...
    let m = line.match(/^([^:\s]+):(\d+):(\d+):\s*(error|warning|fatal error):\s*(.+)$/i);
    if (m) {
      diagnostics.push({ file: m[1], line: Number(m[2]), column: Number(m[3]), severity: m[4].toLowerCase().includes("warn") ? "warning" : "error", message: m[5] });
      continue;
    }

    // TypeScript: main.ts(3,7): error TS2322: ...
    m = line.match(/^([^\s(]+)\((\d+),(\d+)\):\s*(error|warning)\s+(TS\d+:\s*.+)$/i);
    if (m) {
      diagnostics.push({ file: m[1], line: Number(m[2]), column: Number(m[3]), severity: m[4].toLowerCase(), message: m[5] });
      continue;
    }

    // Python: File "main.py", line 4
    m = line.match(/File\s+"([^"]+)",\s+line\s+(\d+)/i);
    if (m) {
      diagnostics.push({ file: m[1], line: Number(m[2]), column: 1, severity: "error", message: line });
      continue;
    }

    // Java: Main.java:4: error: ...
    m = line.match(/^([^:\s]+\.java):(\d+):\s*(error|warning):\s*(.+)$/i);
    if (m) {
      diagnostics.push({ file: m[1], line: Number(m[2]), column: 1, severity: m[3].toLowerCase(), message: m[4] });
      continue;
    }

    // Node.js: main.js:3
    m = line.match(/^([^:\s]+\.(?:js|mjs|cjs)):(\d+)$/i);
    if (m) {
      diagnostics.push({ file: m[1], line: Number(m[2]), column: 1, severity: "error", message: "Runtime or syntax error" });
      continue;
    }

    if (/^(SyntaxError|ReferenceError|TypeError|RangeError|NameError|ZeroDivisionError|Exception|Error):/i.test(line)) {
      diagnostics.push({ file: "", line: null, column: null, severity: "error", message: line });
    }
  }

  return diagnostics;
}

export function isValidGitHubRepoUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  return /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(\.git)?\/?$/.test(trimmed);
}

/**
 * Computes password strength metrics matching backend validation rules
 * (min 8 chars, max 128 chars, requires at least one letter and one number).
 */
export function scorePasswordStrength(password = "") {
  const pw = typeof password === "string" ? password : "";
  if (!pw) {
    return { score: 0, label: "Empty", color: "var(--text-muted)", valid: false, message: "Password is required." };
  }
  const hasMin = pw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasMixed = /[a-z]/.test(pw) && /[A-Z]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  const isLong = pw.length >= 12;

  let score = 0;
  if (hasMin) score += 1;
  if (hasLetter && hasNumber) score += 1;
  if (hasMixed || hasSymbol) score += 1;
  if (isLong && (hasMixed || hasSymbol)) score += 1;

  const valid = hasMin && pw.length <= 128 && hasLetter && hasNumber;
  let message = "";
  if (!hasMin) message = "Use at least 8 characters.";
  else if (pw.length > 128) message = "Password must be 128 characters or fewer.";
  else if (!hasLetter || !hasNumber) message = "Include at least one letter and one number.";

  const meta = [
    { label: "Weak", color: "#C45151" },
    { label: "Weak", color: "#C45151" },
    { label: "Fair", color: "#F5B749" },
    { label: "Strong", color: "#22C58B" },
    { label: "Very Strong", color: "#22C58B" },
  ][Math.min(4, Math.max(0, score))];

  return { score, label: meta.label, color: meta.color, valid, message };
}

export function downloadTextFile(fileName, content) {
  const blob = new Blob([content ?? ""], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || "file.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function safeCopyText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for non-secure contexts or denied clipboard permissions.
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
