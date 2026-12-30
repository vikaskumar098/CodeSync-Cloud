# Private Workspace Guide — CodeSync-Cloud v2.0

Every workspace created in CodeSync-Cloud is **PRIVATE** and protected by a server-verified password. Knowing a Room ID or invitation link alone never grants access to Yjs sync, voice chat, or code execution.

## Creating a Workspace (Launch Workspace)

1. Click **Launch Workspace →** on the landing page (navigates to `/dashboard?action=create`) or **New Workspace** inside the dashboard.
2. Provide:
   - **Workspace Name** (display name shown to collaborators)
   - **Project Name** (used to generate a unique Room ID slug + random hex suffix)
   - **Workspace Password** (minimum 8 characters, at least one letter and one number; live strength bar + show/hide toggle)
   - **Confirm Password** (must match exactly)
3. Click **Create Private Workspace**.
   - The backend hashes the password with `crypto.scrypt` (`N=16384, r=8, p=1, keylen=64`) and stores the record in MongoDB (`codesync.workspaces`).
   - You receive a short-lived signed owner token (`2h` TTL) and are redirected straight into `/room/<roomId>`.
   - The **Invitation Modal** opens automatically with your copyable **Room ID** and **Invitation Link** (`/room/<roomId>?invite=<code>` — the password is **never** included in the URL).

## Joining a Workspace (Join Workspace)

Collaborators can join in three ways:
1. Click **Join Workspace ↗** on the landing page to open the frosted-glass Join modal.
2. Open an invitation link (`/room/<roomId>?invite=<code>`), which auto-populates the Room ID.
3. Enter a Room ID on the Dashboard **Join Existing Room by ID** form.

To enter, the backend (`POST /api/workspaces/:roomId/join`) verifies:
- Room exists and is not closed (`404` / `403`).
- Request is not locked out by brute-force rate limiting (`5` failed attempts / `15 min` → `429`).
- User is not in `revokedUserIds` (`403`).
- Optional `inviteCode` matches the active invitation version (`403` if rotated).
- Password matches the stored `scrypt` hash via `crypto.timingSafeEqual` (`401` on mismatch).

## Owner Security Controls

Inside the editor, open the **Lock** tab in the right collaboration sidebar:

- **Member List:** Displays the Workspace Owner, Active (Online) collaborators, and Offline members.
- **Open / Regenerate Invite Link:** Rotates `inviteCode` and `inviteVersion`, immediately invalidating previous invite URLs.
- **Reset Workspace Password:** Stores a new `scrypt` hash, increments `tokenVersion` & `inviteVersion`, issues a fresh owner token, and **immediately disconnects all non-owner Yjs and Voice WebSockets (`4001`)**.
- **Remove Collaborator:** Removes the user from the room, records their `userId` in `revokedUserIds`, kicks their live Yjs/Voice sockets (`4001`), and blocks reconnection or rejoin.
- **Close Workspace:** Marks the room `closed: true`, increments `tokenVersion`, and disconnects all sockets (`4001`).

## Important Caveat

Workspace accounts currently use persistent browser-generated `userId` profiles + password-protected room tokens (not full email/password user accounts or GitHub OAuth). For production deployment, place CodeSync-Cloud behind HTTPS (`wss://`) and configure a persistent `ROOM_TOKEN_SECRET`.
