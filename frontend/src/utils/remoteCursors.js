import * as Y from "yjs";

function sanitizeClassToken(raw) {
  return String(raw || "peer").replace(/[^a-zA-Z0-9_-]/g, "");
}

function escapeCssContent(text) {
  return String(text || "Guest")
    .slice(0, 20)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]/g, " ");
}

function hexToRgba(hex, alpha = 0.24) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || "")) {
    return `rgba(155, 109, 255, ${alpha})`;
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Manages live named remote cursors & selections in Monaco Editor using Yjs Awareness
 * and Y.RelativePosition. Prevents duplicate decorations and cleans up instantly
 * when collaborators disconnect, leave, or switch files.
 */
export function attachRemoteCursors({ editor, monaco, session, activeFile, yText, localUserId }) {
  const collection = editor.createDecorationsCollection();
  const styleEl = document.createElement("style");
  styleEl.dataset.codesyncCursors = "true";
  document.head.appendChild(styleEl);

  const styledUsers = new Map();

  const updateStyles = (entries) => {
    const cssParts = [];
    for (const { token, username, color } of entries) {
      const selRgba = hexToRgba(color, 0.24);
      const labelText = escapeCssContent(username);
      cssParts.push(
        `.cs-sel-${token} { background-color: ${selRgba}; border-radius: 3px; }`,
        `.cs-caret-${token} { position: relative; border-left: 2px solid ${color}; margin-left: -1px; pointer-events: none; }`,
        `.cs-caret-${token}::after {` +
          ` content: "${labelText}";` +
          ` position: absolute; top: -18px; left: -1px;` +
          ` background: ${color}; color: #ffffff;` +
          ` font-family: Inter, system-ui, sans-serif; font-size: 10px; font-weight: 600;` +
          ` line-height: 1.2; padding: 1px 6px; border-radius: 5px 5px 5px 1px;` +
          ` white-space: nowrap; z-index: 30; pointer-events: none;` +
          ` box-shadow: 0 3px 10px rgba(0,0,0,0.28); }`
      );
    }
    styleEl.textContent = cssParts.join("\n");
  };

  const renderRemoteCursors = () => {
    const model = editor.getModel();
    if (!model) return;

    const decorations = [];
    const seenUsers = new Map();
    const states = session.provider.awareness.getStates();
    const localClientId = session.provider.awareness.clientID;
    const textLength = model.getValueLength();

    states.forEach((state, clientId) => {
      if (clientId === localClientId) return;
      const user = state?.user;
      const cursor = state?.cursor;
      if (!user?.username || !cursor || cursor.file !== activeFile) return;
      if (localUserId && user.userId === localUserId) return;

      let anchorAbs = null;
      let headAbs = null;
      try {
        if (cursor.anchor && cursor.head) {
          anchorAbs = Y.createAbsolutePositionFromRelativePosition(
            Y.createRelativePositionFromJSON(cursor.anchor),
            session.ydoc
          );
          headAbs = Y.createAbsolutePositionFromRelativePosition(
            Y.createRelativePositionFromJSON(cursor.head),
            session.ydoc
          );
        }
      } catch {
        return;
      }

      if (!anchorAbs || !headAbs || anchorAbs.type !== yText || headAbs.type !== yText) {
        return;
      }

      const anchorOffset = Math.min(textLength, Math.max(0, anchorAbs.index));
      const headOffset = Math.min(textLength, Math.max(0, headAbs.index));
      const color = /^#[0-9a-f]{6}$/i.test(user.color || "") ? user.color : "#9B6DFF";
      const token = sanitizeClassToken(`${user.userId || clientId}-${clientId}`);

      seenUsers.set(token, { token, username: user.username, color });

      const headPos = model.getPositionAt(headOffset);

      // Selection range highlight
      if (anchorOffset !== headOffset) {
        const startOffset = Math.min(anchorOffset, headOffset);
        const endOffset = Math.max(anchorOffset, headOffset);
        const startPos = model.getPositionAt(startOffset);
        const endPos = model.getPositionAt(endOffset);
        decorations.push({
          range: new monaco.Range(
            startPos.lineNumber,
            startPos.column,
            endPos.lineNumber,
            endPos.column
          ),
          options: {
            className: `cs-sel-${token}`,
            hoverMessage: { value: `Selected by **${user.username}**` },
          },
        });
      }

      // Remote caret + floating name pill + overview ruler tick
      decorations.push({
        range: new monaco.Range(
          headPos.lineNumber,
          headPos.column,
          headPos.lineNumber,
          headPos.column
        ),
        options: {
          beforeContentClassName: `cs-caret-${token}`,
          stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
          overviewRuler: {
            color,
            position: monaco.editor.OverviewRulerLane.Center,
          },
        },
      });
    });

    // Rebuild dynamic CSS rules only when participant set/colors/names change
    const nextSignature = JSON.stringify(Array.from(seenUsers.entries()));
    if (styledUsers.get("sig") !== nextSignature) {
      styledUsers.set("sig", nextSignature);
      updateStyles(seenUsers.values());
    }

    collection.set(decorations);
  };

  session.provider.awareness.on("change", renderRemoteCursors);
  yText.observe(renderRemoteCursors);
  renderRemoteCursors();

  return () => {
    session.provider.awareness.off("change", renderRemoteCursors);
    yText.unobserve(renderRemoteCursors);
    collection.clear();
    styleEl.remove();
  };
}
