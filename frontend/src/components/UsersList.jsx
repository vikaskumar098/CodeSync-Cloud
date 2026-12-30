import { pickAvatarColor } from "../utils/helpers"

function UsersList({ users }) {
  return (
    <div className="p-3 space-y-3">
      <h2 className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent-primary)] font-semibold px-1">
        Online ({users.length})
      </h2>

      <div className="flex flex-col gap-2">
        {users.map((user, index) => {
          const safeName = (user.username || "").trim() || "Guest"
          const initial = safeName.charAt(0).toUpperCase()
          const avatarBg = /^#[0-9a-f]{6}$/i.test(user.color || "")
            ? user.color
            : pickAvatarColor(safeName)

          return (
            <div
              key={user.clientId ?? `${safeName}-${index}`}
              className="rounded-xl bg-[var(--bg-panel)] border border-[var(--border-color)] p-2.5 flex items-center gap-2.5"
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 border border-[var(--border-strong)]"
                style={{ background: avatarBg }}
              >
                {initial}
              </div>
              <div className="min-w-0">
                <p className="text-[var(--text-primary)] text-xs font-medium truncate">{safeName}</p>
                <p className="text-[var(--status-success)] text-[10px]">Online · Yjs</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default UsersList
