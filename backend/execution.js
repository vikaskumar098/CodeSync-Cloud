import crypto from "crypto";

export const SUPPORTED_LANGUAGES = [
  {
    id: "javascript",
    label: "JavaScript",
    runtime: "Node.js 20",
    extension: ".js",
    monaco: "javascript",
    compiled: false,
    timeoutMs: 8000,
    memory: "256m",
  },
  {
    id: "typescript",
    label: "TypeScript",
    runtime: "TypeScript 5.7 + Node.js 20",
    extension: ".ts",
    monaco: "typescript",
    compiled: true,
    timeoutMs: 12000,
    memory: "384m",
  },
  {
    id: "python",
    label: "Python",
    runtime: "Python 3.12",
    extension: ".py",
    monaco: "python",
    compiled: false,
    timeoutMs: 8000,
    memory: "256m",
  },
  {
    id: "java",
    label: "Java",
    runtime: "OpenJDK 21",
    extension: ".java",
    monaco: "java",
    compiled: true,
    timeoutMs: 15000,
    memory: "384m",
  },
  {
    id: "c",
    label: "C",
    runtime: "GCC (Alpine musl)",
    extension: ".c",
    monaco: "c",
    compiled: true,
    timeoutMs: 10000,
    memory: "256m",
  },
  {
    id: "cpp",
    label: "C++",
    runtime: "G++ 17 (Alpine musl)",
    extension: ".cpp",
    monaco: "cpp",
    compiled: true,
    timeoutMs: 10000,
    memory: "256m",
  },
  {
    id: "go",
    label: "Go",
    runtime: "Go 1.22",
    extension: ".go",
    monaco: "go",
    compiled: true,
    timeoutMs: 15000,
    memory: "384m",
  },
];

const SUPPORTED_IDS = new Set(SUPPORTED_LANGUAGES.map((l) => l.id));
const ROOM_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const MAX_CODE_BYTES = 64 * 1024;
const MAX_STDIN_BYTES = 32 * 1024;

export function createSlidingRateLimiter({ windowMs = 60_000, maxRequests = 12 } = {}) {
  const hits = new Map();

  return function checkLimit(key) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      hits.set(key, recent);
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    hits.set(key, recent);
    // Keep memory bounded by opportunistically pruning stale keys.
    if (hits.size > 1000) {
      for (const [k, list] of hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) hits.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  };
}

export function validateExecutionRequest(body = {}) {
  const language = String(body.language || "").toLowerCase().trim();
  if (!SUPPORTED_IDS.has(language)) {
    return {
      valid: false,
      status: 400,
      error: `Unsupported language "${language || "(empty)"}". Supported: ${Array.from(SUPPORTED_IDS).join(", ")}.`,
    };
  }

  if (typeof body.code !== "string" || !body.code.trim()) {
    return {
      valid: false,
      status: 400,
      error: "Source code cannot be empty.",
    };
  }

  if (Buffer.byteLength(body.code, "utf8") > MAX_CODE_BYTES) {
    return {
      valid: false,
      status: 413,
      error: `Source code exceeds the ${MAX_CODE_BYTES / 1024} KiB limit.`,
    };
  }

  const stdin = typeof body.stdin === "string" ? body.stdin : "";
  if (Buffer.byteLength(stdin, "utf8") > MAX_STDIN_BYTES) {
    return {
      valid: false,
      status: 413,
      error: `Standard input exceeds the ${MAX_STDIN_BYTES / 1024} KiB limit.`,
    };
  }

  const username = typeof body.username === "string" ? body.username.trim().slice(0, 32) : "";
  if (!username) {
    return {
      valid: false,
      status: 401,
      error: "A valid workspace session username is required to execute code.",
    };
  }

  const roomId = typeof body.roomId === "string" ? body.roomId.trim() : "standalone";
  if (roomId !== "standalone" && !ROOM_NAME_REGEX.test(roomId)) {
    return {
      valid: false,
      status: 400,
      error: "Invalid room identifier.",
    };
  }

  return {
    valid: true,
    value: {
      language,
      code: body.code,
      stdin,
      username,
      roomId,
    },
  };
}

export function createExecutionRouter({
  executorUrl = process.env.EXECUTOR_URL || "http://127.0.0.1:4000",
  executorToken = process.env.EXECUTOR_TOKEN || "",
  rateLimitMax = Number(process.env.EXECUTION_RATE_LIMIT_MAX) || 12,
  rateLimitWindowMs = Number(process.env.EXECUTION_RATE_LIMIT_WINDOW_MS) || 60_000,
  enableLogging = process.env.NODE_ENV !== "test",
} = {}) {
  const checkLimit = createSlidingRateLimiter({
    windowMs: rateLimitWindowMs,
    maxRequests: rateLimitMax,
  });

  async function probeExecutor() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(`${executorUrl}/health`, { signal: controller.signal });
      if (!res.ok) return { reachable: false, dockerAvailable: false, reason: "Execution worker returned an error." };
      const data = await res.json();
      return {
        reachable: true,
        dockerAvailable: Boolean(data.dockerAvailable),
        dockerVersion: data.dockerVersion || null,
        reason: data.reason || null,
        languages: Array.isArray(data.languages) ? data.languages : null,
      };
    } catch {
      return {
        reachable: false,
        dockerAvailable: false,
        reason: "Execution worker service is not running. Start executor/server.js and Docker Desktop.",
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function handleLanguages(_req, res) {
    const health = await probeExecutor();
    const availability = new Map((health.languages || []).map((l) => [l.id, Boolean(l.available)]));

    res.status(200).json({
      success: true,
      executorReachable: health.reachable,
      dockerAvailable: health.dockerAvailable,
      reason: health.reason || null,
      languages: SUPPORTED_LANGUAGES.map((lang) => ({
        ...lang,
        available: health.dockerAvailable ? Boolean(availability.get(lang.id)) : false,
      })),
    });
  }

  async function handleExecute(req, res) {
    const validation = validateExecutionRequest(req.body);
    if (!validation.valid) {
      return res.status(validation.status).json({
        success: false,
        status: validation.status === 401 ? "unauthorized" : "invalid_input",
        error: validation.error,
      });
    }

    const { language, code, stdin, username, roomId } = validation.value;
    const authUserId = req.workspaceAuth?.payload?.userId || username.toLowerCase();
    const rateKey = `${req.ip || "local"}:${roomId}:${authUserId}`;
    const limit = checkLimit(rateKey);
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({
        success: false,
        status: "rate_limited",
        error: `Execution rate limit reached. Try again in ${limit.retryAfterSec}s.`,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    const requestId = crypto.randomUUID();

    try {
      const headers = { "Content-Type": "application/json" };
      if (executorToken) headers["X-Executor-Token"] = executorToken;

      const execRes = await fetch(`${executorUrl}/run`, {
        method: "POST",
        headers,
        body: JSON.stringify({ language, code, stdin }),
        signal: controller.signal,
      });

      const data = await execRes.json().catch(() => ({}));
      const responsePayload = {
        success: Boolean(data.success),
        executionId: data.executionId || requestId,
        language,
        status: data.status || (execRes.ok ? "completed" : "unavailable"),
        compiled: typeof data.compiled === "boolean" ? data.compiled : null,
        stdout: typeof data.stdout === "string" ? data.stdout : "",
        stderr: typeof data.stderr === "string" ? data.stderr : "",
        exitCode: data.exitCode ?? null,
        durationMs: Number(data.durationMs) || 0,
        error: data.error || null,
        executedBy: username,
        roomId,
        timestamp: Date.now(),
      };

      if (enableLogging) {
        console.log(
          `[exec] room=${roomId} user=${username} lang=${language} status=${responsePayload.status} ms=${responsePayload.durationMs}`
        );
      }

      return res.status(execRes.status).json(responsePayload);
    } catch (err) {
      const isTimeout = err?.name === "AbortError";
      return res.status(503).json({
        success: false,
        executionId: requestId,
        language,
        status: isTimeout ? "timeout" : "unavailable",
        compiled: null,
        stdout: "",
        stderr: "",
        exitCode: null,
        durationMs: 0,
        error: isTimeout
          ? "Execution worker timed out before responding."
          : "Execution sandbox service is unavailable. Ensure Docker Desktop and executor/server.js are running.",
        executedBy: username,
        roomId,
        timestamp: Date.now(),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return { handleLanguages, handleExecute, probeExecutor };
}
