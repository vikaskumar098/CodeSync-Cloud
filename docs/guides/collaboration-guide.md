# Real-Time Collaboration & Voice Guide — CodeSync-Cloud v2.0

CodeSync-Cloud combines conflict-free code editing, live named cursors, team chat, isolated multi-language execution, and optional audio-only voice chat inside one workspace.

## Real-Time Code Sync (`Y.Text` CRDT)

- Each file in a workspace is backed by a character-level `Y.Text` CRDT inside the room's `Y.Doc` (`fileTexts` map), allowing multiple developers to edit the same line simultaneously without clobbering changes.
- File create, rename, and delete operations execute inside atomic `ydoc.transact()` calls.
- Legacy string entries in `files` are upgraded automatically on first sync.
- **Default Room Seeding:** `index.js` is only created after the initial server `sync` event completes on an empty room, preventing race-condition overwrites.

## Live Named Cursors & Follow Mode

- Presence is powered by the **Yjs Awareness Protocol** using stable `userId` values and deterministic high-contrast colors.
- Every remote collaborator appears with:
  - A caret matching their unique color.
  - A floating username label directly above the cursor.
  - Translucent selection range highlighting and overview-ruler markers.
- Cursor positions automatically remap across remote insertions/deletions and disappear immediately on disconnect or file switch.
- Open the **Room** tab in the right sidebar and click **Follow Cursor** on any collaborator to jump directly to their active file and line.

## Team Chat & Activity Feed

- **Chat tab:** Real-time room chat synced via `Y.Array` (`chat`), with unread count badges and sender-only deletion.
- **Feed tab:** Live join, leave, and code execution events for the current session.

## Audio-Only Voice Chat (WebRTC)

- Click **Voice** in the top editor toolbar to toggle the **draggable, resizable, minimizable** floating panel.
- **Strictly audio-only** (`getUserMedia({ audio: true, video: false })`) — no camera permissions or `<video>` elements.
- Signaling runs over an isolated WebSocket channel (`/voice/<roomId>?token=<hmac>`) separate from Yjs document sync.
- Server enforces token-verified `userId`/`username` and room isolation; includes mute/unmute, real Web Audio API Voice Activity Detection (speaking ring), auto-reconnect (stopping cleanly on `4001`/`1008` revocation), and full microphone track cleanup on leave.
- **Scale note:** Mesh WebRTC supports up to `8` concurrent speakers per room (`MAX_VOICE_PEERS_PER_ROOM`). Larger calls require an SFU such as LiveKit or mediasoup.

## Isolated Multi-Language Code Execution

- Select a language in the top toolbar (`JavaScript`, `TypeScript`, `Python`, `Java`, `C`, `C++`, `Go`) and click **Run**.
- The frontend sends `Authorization: Bearer <roomToken>` to `POST /api/execute`.
- The backend verifies room access and proxies execution to `executor/server.js`, which runs the code inside an ephemeral hardened container (`--network none`, `--read-only`, `--cap-drop ALL`, `UID 65534`) and streams results into the **Output**, **Problems** (clickable compiler diagnostics), and **Debug Console** tabs.
