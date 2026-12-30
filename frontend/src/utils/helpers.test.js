import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildWorkspaceSearch,
  clampFontSize,
  formatRelativeTime,
  generateRoomSlug,
  getLanguageFromFilename,
  getRoomIdFromLocation,
  isValidGitHubRepoUrl,
  mapFileToExecutionLanguage,
  parseDiagnostics,
  pickAvatarColor,
  sanitizeUsername,
  scorePasswordStrength,
  searchWorkspaceEntries,
  validateFilename,
  validateRoomId,
} from "./helpers.js";

describe("frontend helper utilities", () => {
  it("sanitizes and trims usernames with max length 32", () => {
    assert.equal(sanitizeUsername("  Alice  "), "Alice");
    assert.equal(sanitizeUsername("   "), "");
    assert.equal(sanitizeUsername("a".repeat(50)).length, 32);
  });

  it("validates room IDs and generates safe room slugs", () => {
    assert.deepEqual(validateRoomId(" team-sprint_1 "), { valid: true, value: "team-sprint_1" });
    assert.equal(validateRoomId("").valid, false);
    assert.equal(validateRoomId("../bad").valid, false);
    const slug = generateRoomSlug("My API Service!");
    assert.equal(validateRoomId(slug).valid, true);
    assert.match(slug, /^my-api-service-[a-z0-9]{4}$/);
  });

  it("encodes special characters safely in workspace search string", () => {
    const qs = buildWorkspaceSearch("Alice & Bob", "team-room");
    const params = new URLSearchParams(qs);
    assert.equal(params.get("username"), "Alice & Bob");
    assert.equal(params.get("room"), "team-room");
  });

  it("parses valid room IDs from query or path and falls back safely", () => {
    assert.equal(getRoomIdFromLocation({ search: "?room=sprint-1", pathname: "/" }), "sprint-1");
    assert.equal(getRoomIdFromLocation({ search: "", pathname: "/room/demo_42" }), "demo_42");
    assert.equal(getRoomIdFromLocation({ search: "?room=../bad", pathname: "/" }), "monaco-demo");
  });

  it("validates filenames and rejects traversal or duplicates", () => {
    assert.deepEqual(validateFilename(" app.py ", ["index.js"]), { valid: true, value: "app.py" });
    assert.equal(validateFilename("   ", []).valid, false);
    assert.equal(validateFilename("../secret", []).valid, false);
    assert.equal(validateFilename("dir/file.js", []).valid, false);
    assert.equal(validateFilename("index.js", ["index.js"]).valid, false);
  });

  it("always returns valid 6-digit hex avatar colors", () => {
    for (const name of ["Alice", "Bob", "", "user-123", "Z"]) {
      assert.match(pickAvatarColor(name), /^#[0-9a-f]{6}$/i);
    }
  });

  it("maps file extensions to Monaco languages", () => {
    assert.equal(getLanguageFromFilename("main.py"), "python");
    assert.equal(getLanguageFromFilename("index.tsx"), "typescript");
    assert.equal(getLanguageFromFilename("main.go"), "go");
    assert.equal(getLanguageFromFilename("main.c"), "c");
    assert.equal(getLanguageFromFilename("notes.txt"), "plaintext");
  });

  it("clamps editor font size", () => {
    assert.equal(clampFontSize(8), 12);
    assert.equal(clampFontSize(20), 20);
    assert.equal(clampFontSize(99), 28);
    assert.equal(clampFontSize("bad"), 15);
  });

  it("validates GitHub repository URLs strictly", () => {
    assert.equal(isValidGitHubRepoUrl("https://github.com/vikaskumar098/CodeSync-Cloud.git"), true);
    assert.equal(isValidGitHubRepoUrl("https://github.com/org/repo"), true);
    assert.equal(isValidGitHubRepoUrl("http://evil.com/org/repo"), false);
    assert.equal(isValidGitHubRepoUrl("javascript:alert(1)"), false);
  });

  it("formats relative timestamps cleanly", () => {
    assert.equal(formatRelativeTime(Date.now() - 5000), "Just now");
    assert.equal(formatRelativeTime(Date.now() - 120000), "2m ago");
    assert.equal(formatRelativeTime(Date.now() - 7200000), "2h ago");
  });

  it("maps filenames to supported execution languages", () => {
    assert.equal(mapFileToExecutionLanguage("app.py"), "python");
    assert.equal(mapFileToExecutionLanguage("Main.java"), "java");
    assert.equal(mapFileToExecutionLanguage("sol.cpp"), "cpp");
    assert.equal(mapFileToExecutionLanguage("main.go"), "go");
    assert.equal(mapFileToExecutionLanguage("README.md"), "javascript");
  });

  it("parses GCC, TypeScript, Python, and Java diagnostics", () => {
    const cpp = parseDiagnostics("main.cpp:7:5: error: expected ';' before 'return'");
    assert.equal(cpp[0].line, 7);
    assert.equal(cpp[0].column, 5);
    const ts = parseDiagnostics("main.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.");
    assert.equal(ts[0].line, 3);
    assert.equal(ts[0].column, 7);
    const py = parseDiagnostics('File "main.py", line 4\nNameError: name "x" is not defined');
    assert.equal(py[0].line, 4);
    const jv = parseDiagnostics("Main.java:6: error: ';' expected");
    assert.equal(jv[0].line, 6);
  });

  it("searches across synced workspace files accurately", () => {
    const entries = [
      { file: "index.js", content: "function sum(a, b) {\n  return a + b;\n}" },
      { file: "app.py", content: "print('hello')\n# sum helper" },
    ];
    const hits = searchWorkspaceEntries(entries, "sum");
    assert.equal(hits.length, 2);
    assert.equal(hits[0].file, "index.js");
    assert.equal(hits[0].line, 1);
    assert.equal(hits[1].file, "app.py");
    assert.equal(hits[1].line, 2);
  });

  it("scores password strength matching backend policy", () => {
    assert.equal(scorePasswordStrength("").valid, false);
    assert.equal(scorePasswordStrength("short1").valid, false);
    assert.equal(scorePasswordStrength("onlyletters").valid, false);
    assert.equal(scorePasswordStrength("123456789").valid, false);
    const fair = scorePasswordStrength("abcd1234");
    assert.equal(fair.valid, true);
    const strong = scorePasswordStrength("CodeSync#2026!");
    assert.equal(strong.valid, true);
    assert.equal(strong.score, 4);
    assert.equal(strong.label, "Very Strong");
  });
});
