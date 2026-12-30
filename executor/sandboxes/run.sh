#!/bin/sh
set -u

TOKEN="${CS_STAGE_TOKEN:-cs-stage}"
LANG_ID="${CS_LANG:-}"
unset CS_STAGE_TOKEN CS_LANG

WORK="/tmp/work"
mkdir -p "$WORK"
cd "$WORK" || exit 1

# Read exactly 3 lines from stdin: filename_b64, code_b64, stdin_b64
IFS= read -r FILE_B64 || exit 2
IFS= read -r CODE_B64 || exit 2
IFS= read -r STDIN_B64 || STDIN_B64=""

FILE_NAME=$(printf '%s' "$FILE_B64" | base64 -d 2>/dev/null || printf '')
case "$FILE_NAME" in
  ""|*/*|*\\*|*..*)
    printf 'Invalid execution filename.\n' >&2
    exit 2
    ;;
esac

SRC="$WORK/$FILE_NAME"
STDIN_FILE="$WORK/stdin.txt"

printf '%s' "$CODE_B64" | base64 -d > "$SRC" 2>/dev/null || {
  printf 'Failed to decode source code payload.\n' >&2
  exit 2
}

if [ -n "$STDIN_B64" ]; then
  printf '%s' "$STDIN_B64" | base64 -d > "$STDIN_FILE" 2>/dev/null || : > "$STDIN_FILE"
else
  : > "$STDIN_FILE"
fi

fail_compile() {
  RC="$1"
  printf '\n__STAGE__:%s:COMPILE_ERROR:%s\n' "$TOKEN" "$RC" >&2
  exit "$RC"
}

case "$LANG_ID" in
  javascript)
    exec node "$SRC" < "$STDIN_FILE"
    ;;
  typescript)
    OUT_DIR="$WORK/ts-out"
    mkdir -p "$OUT_DIR"
    tsc --target ES2022 --module CommonJS --moduleResolution node --typeRoots /usr/local/lib/node_modules/@types --types node --outDir "$OUT_DIR" --strict false --skipLibCheck "$SRC" >&2
    RC=$?
    [ "$RC" -eq 0 ] || fail_compile "$RC"
    OUT_JS="$OUT_DIR/$(basename "$SRC" .ts).js"
    exec node "$OUT_JS" < "$STDIN_FILE"
    ;;
  python)
    exec python3 -u "$SRC" < "$STDIN_FILE"
    ;;
  java)
    OUT_DIR="$WORK/java-out"
    mkdir -p "$OUT_DIR"
    javac -encoding UTF-8 -d "$OUT_DIR" "$SRC"
    RC=$?
    [ "$RC" -eq 0 ] || fail_compile "$RC"
    MAIN_CLASS="$(basename "$SRC" .java)"
    exec java -Xmx128m -XX:ActiveProcessorCount=1 -cp "$OUT_DIR" "$MAIN_CLASS" < "$STDIN_FILE"
    ;;
  c)
    BIN="$WORK/prog"
    gcc -O2 -Wall -Wextra "$SRC" -lm -o "$BIN"
    RC=$?
    [ "$RC" -eq 0 ] || fail_compile "$RC"
    exec "$BIN" < "$STDIN_FILE"
    ;;
  cpp)
    BIN="$WORK/prog"
    g++ -std=c++17 -O2 -Wall -Wextra "$SRC" -o "$BIN"
    RC=$?
    [ "$RC" -eq 0 ] || fail_compile "$RC"
    exec "$BIN" < "$STDIN_FILE"
    ;;
  go)
    export GOTMPDIR="$WORK/gotmp"
    export HOME="$WORK"
    export GOCACHE="${GOCACHE:-/opt/gocache}"
    mkdir -p "$GOTMPDIR"
    BIN="$WORK/prog"
    go build -o "$BIN" "$SRC"
    RC=$?
    [ "$RC" -eq 0 ] || fail_compile "$RC"
    exec "$BIN" < "$STDIN_FILE"
    ;;
  *)
    printf 'Unsupported language: %s\n' "$LANG_ID" >&2
    exit 2
    ;;
esac
