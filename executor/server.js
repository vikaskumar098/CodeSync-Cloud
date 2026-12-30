import crypto from "crypto";
import { spawn } from "child_process";
import http from "http";
import { LANGUAGES, resolveJavaFilename } from "./languages.js";

const PORT = Number(process.env.EXECUTOR_PORT) || 4000;
const HOST = process.env.EXECUTOR_HOST || "127.0.0.1";
const EXECUTOR_TOKEN = process.env.EXECUTOR_TOKEN || "";
const MAX_CODE_BYTES = Number(process.env.MAX_CODE_BYTES) || 64 * 1024;
const MAX_STDIN_BYTES = Number(process.env.MAX_STDIN_BYTES) || 32 * 1024;
const MAX_OUTPUT_BYTES = Number(process.env.MAX_OUTPUT_BYTES) || 64 * 1024;
const MAX_CONCURRENT = Number(process.env.MAX_CONCURRENT_EXECUTIONS) || 4;
const HARD_TIMEOUT_MS = Number(process.env.EXECUTION_MAX_TIMEOUT_MS) || 15000;
const CPUS = process.env.SANDBOX_CPUS || "0.5";

let activeRuns = 0;

function sanitizeOutput(text) {
  return String(text || "")
    .replaceAll("/tmp/work/", "")
    .replaceAll("/runner/run.sh", "runner");
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function checkDockerDaemon() {
  return new Promise((resolve) => {
    const proc = spawn("docker", ["info", "--format", "{{.ServerVersion}}"], {
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      resolve({ available: false, reason: "Docker Engine check timed out." });
    }, 3000);
    proc.stdout.on("data", (d) => (out += d.toString()));
    proc.on("error", () => {
      clearTimeout(timer);
      resolve({ available: false, reason: "Docker CLI is unavailable on executor host." });
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0 && out.trim()) {
        resolve({ available: true, version: out.trim() });
      } else {
        resolve({
          available: false,
          reason: "Docker Engine is not running on executor host. Start Docker Desktop to enable isolated execution.",
        });
      }
    });
  });
}

function listAvailableImages() {
  return new Promise((resolve) => {
    const proc = spawn("docker", ["images", "--format", "{{.Repository}}:{{.Tag}}"], {
      shell: false,
      stdio: ["ignore", "pipe", "ignore"],
    });
    let out = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      resolve(new Set());
    }, 3000);
    proc.stdout.on("data", (d) => (out += d.toString()));
    proc.on("error", () => {
      clearTimeout(timer);
      resolve(new Set());
    });
    proc.on("close", () => {
      clearTimeout(timer);
      resolve(
        new Set(
          out
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
        )
      );
    });
  });
}

function forceRemoveContainer(name) {
  const killer = spawn("docker", ["rm", "-f", name], {
    shell: false,
    stdio: "ignore",
  });
  killer.on("error", () => {});
}

export async function executeInSandbox({ languageId, code, stdin = "", timeoutMs }) {
  const spec = LANGUAGES[languageId];
  if (!spec) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        status: "unsupported_language",
        error: `Unsupported language: ${languageId}`,
      },
    };
  }

  const dockerStatus = await checkDockerDaemon();
  if (!dockerStatus.available) {
    return {
      statusCode: 503,
      payload: {
        success: false,
        status: "unavailable",
        language: spec.id,
        error: dockerStatus.reason,
        stdout: "",
        stderr: "",
        exitCode: null,
        durationMs: 0,
      },
    };
  }

  const images = await listAvailableImages();
  if (!images.has(spec.image)) {
    return {
      statusCode: 503,
      payload: {
        success: false,
        status: "unavailable",
        language: spec.id,
        error: `Sandbox image ${spec.image} is not built yet. Run executor/build-sandboxes.ps1.`,
        stdout: "",
        stderr: "",
        exitCode: null,
        durationMs: 0,
      },
    };
  }

  if (activeRuns >= MAX_CONCURRENT) {
    return {
      statusCode: 429,
      payload: {
        success: false,
        status: "busy",
        language: spec.id,
        error: "Execution worker is at capacity. Please retry shortly.",
        stdout: "",
        stderr: "",
        exitCode: null,
        durationMs: 0,
      },
    };
  }

  const executionId = crypto.randomUUID();
  const containerName = `cs-run-${executionId.slice(0, 12)}`;
  const stageToken = crypto.randomBytes(8).toString("hex");
  const filename = spec.id === "java" ? resolveJavaFilename(code) : spec.filename;
  const effectiveTimeout = Math.min(
    HARD_TIMEOUT_MS,
    Math.max(1000, Number(timeoutMs) || spec.timeoutMs)
  );

  // Strict hardened container flags — no network, read-only root, no caps, non-root, no host mounts.
  const dockerArgs = [
    "run",
    "--rm",
    "-i",
    "--name",
    containerName,
    "--network",
    "none",
    "--read-only",
    "--tmpfs",
    `/tmp:rw,exec,nosuid,nodev,size=${spec.tmpfsSize || "64m"}`,
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges",
    "--user",
    "65534:65534",
    "--cpus",
    CPUS,
    "--memory",
    spec.memory,
    "--memory-swap",
    spec.memory,
    "--pids-limit",
    String(spec.pidsLimit),
    "--ulimit",
    `fsize=${spec.fsizeLimit || 10485760}:${spec.fsizeLimit || 10485760}`,
    "--ulimit",
    `nofile=${spec.nofileLimit}:${spec.nofileLimit}`,
    "-e",
    `CS_LANG=${spec.id}`,
    "-e",
    `CS_STAGE_TOKEN=${stageToken}`,
    spec.image,
  ];

  const payloadLines =
    [
      Buffer.from(filename, "utf8").toString("base64"),
      Buffer.from(code, "utf8").toString("base64"),
      Buffer.from(stdin, "utf8").toString("base64"),
    ].join("\n") + "\n";

  activeRuns += 1;
  const startedAt = Date.now();

  try {
    const result = await new Promise((resolve) => {
      const proc = spawn("docker", dockerArgs, {
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      });

      const stdoutChunks = [];
      const stderrChunks = [];
      let stdoutBytes = 0;
      let stderrBytes = 0;
      let stdoutTruncated = false;
      let stderrTruncated = false;
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        forceRemoveContainer(containerName);
        proc.kill("SIGKILL");
      }, effectiveTimeout);

      proc.stdout.on("data", (chunk) => {
        if (stdoutBytes >= MAX_OUTPUT_BYTES) {
          stdoutTruncated = true;
          return;
        }
        const slice = chunk.subarray(0, MAX_OUTPUT_BYTES - stdoutBytes);
        stdoutChunks.push(slice);
        stdoutBytes += slice.length;
        if (slice.length < chunk.length) stdoutTruncated = true;
      });

      proc.stderr.on("data", (chunk) => {
        if (stderrBytes >= MAX_OUTPUT_BYTES) {
          stderrTruncated = true;
          return;
        }
        const slice = chunk.subarray(0, MAX_OUTPUT_BYTES - stderrBytes);
        stderrChunks.push(slice);
        stderrBytes += slice.length;
        if (slice.length < chunk.length) stderrTruncated = true;
      });

      proc.on("error", (err) => {
        clearTimeout(timer);
        resolve({
          exitCode: null,
          stdout: "",
          stderr: err.message,
          timedOut: false,
          spawnError: true,
        });
      });

      proc.on("close", (code) => {
        clearTimeout(timer);
        resolve({
          exitCode: code,
          stdout: Buffer.concat(stdoutChunks).toString("utf8"),
          stderr: Buffer.concat(stderrChunks).toString("utf8"),
          stdoutTruncated,
          stderrTruncated,
          timedOut,
          spawnError: false,
        });
      });

      proc.stdin.write(payloadLines);
      proc.stdin.end();
    });

    const durationMs = Date.now() - startedAt;
    const compileMarker = `__STAGE__:${stageToken}:COMPILE_ERROR:`;
    let stderr = result.stderr || "";
    let status = "completed";
    let compiled = !spec.compiled || true;

    if (result.spawnError) {
      status = "unavailable";
    } else if (result.timedOut) {
      status = "timeout";
      stderr = `${stderr}\nExecution timed out after ${effectiveTimeout}ms.`.trim();
    } else if (stderr.includes(compileMarker)) {
      status = "compile_error";
      compiled = false;
      stderr = stderr.replace(new RegExp(`\\n?${compileMarker}\\d+\\n?`, "g"), "").trim();
    } else if (result.exitCode === 137) {
      status = "memory_limit";
      stderr = `${stderr}\nProcess terminated (possible memory limit of ${spec.memory} exceeded).`.trim();
    } else if (result.exitCode !== 0) {
      status = "runtime_error";
    }

    let stdout = result.stdout || "";
    if (result.stdoutTruncated) stdout += "\n...[stdout truncated at 64 KiB]";
    if (result.stderrTruncated) stderr += "\n...[stderr truncated at 64 KiB]";

    return {
      statusCode: 200,
      payload: {
        success: status === "completed",
        executionId,
        language: spec.id,
        status,
        compiled,
        stdout: sanitizeOutput(stdout),
        stderr: sanitizeOutput(stderr),
        exitCode: result.exitCode,
        durationMs,
      },
    };
  } finally {
    activeRuns -= 1;
  }
}

function readJsonBody(req, limitBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

function isAuthorized(req) {
  if (!EXECUTOR_TOKEN) return true; // Local loopback mode only when unset
  const header = String(req.headers["x-executor-token"] || "");
  const a = Buffer.from(header);
  const b = Buffer.from(EXECUTOR_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    const dockerStatus = await checkDockerDaemon();
    const images = dockerStatus.available ? await listAvailableImages() : new Set();
    const languages = Object.values(LANGUAGES).map((l) => ({
      id: l.id,
      label: l.label,
      runtime: l.runtime,
      extension: l.extension,
      monaco: l.monaco,
      compiled: l.compiled,
      timeoutMs: l.timeoutMs,
      memory: l.memory,
      available: dockerStatus.available && images.has(l.image),
    }));
    sendJson(res, 200, {
      status: dockerStatus.available ? "ready" : "docker_unavailable",
      dockerAvailable: dockerStatus.available,
      dockerVersion: dockerStatus.version || null,
      reason: dockerStatus.reason || null,
      activeRuns,
      maxConcurrent: MAX_CONCURRENT,
      languages,
    });
    return;
  }

  if (req.method === "POST" && req.url === "/run") {
    if (!isAuthorized(req)) {
      sendJson(res, 401, { success: false, status: "unauthorized", error: "Invalid executor token." });
      return;
    }
    try {
      const body = await readJsonBody(req);
      const languageId = String(body.language || "").toLowerCase().trim();
      const code = typeof body.code === "string" ? body.code : "";
      const stdin = typeof body.stdin === "string" ? body.stdin : "";

      if (!code.trim()) {
        sendJson(res, 400, { success: false, status: "invalid_input", error: "Source code cannot be empty." });
        return;
      }
      if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
        sendJson(res, 413, { success: false, status: "invalid_input", error: `Source code exceeds ${MAX_CODE_BYTES} bytes.` });
        return;
      }
      if (Buffer.byteLength(stdin, "utf8") > MAX_STDIN_BYTES) {
        sendJson(res, 413, { success: false, status: "invalid_input", error: `Stdin exceeds ${MAX_STDIN_BYTES} bytes.` });
        return;
      }

      const { statusCode, payload } = await executeInSandbox({
        languageId,
        code,
        stdin,
        timeoutMs: body.timeoutMs,
      });
      sendJson(res, statusCode, payload);
    } catch (err) {
      if (err.message === "BODY_TOO_LARGE") {
        sendJson(res, 413, { success: false, error: "Request body too large." });
      } else {
        sendJson(res, 400, { success: false, error: "Invalid JSON payload." });
      }
    }
    return;
  }

  sendJson(res, 404, { success: false, error: "Not found" });
});

server.listen(PORT, HOST, () => {
  console.log(`CodeSync isolated executor worker listening on http://${HOST}:${PORT}`);
});
