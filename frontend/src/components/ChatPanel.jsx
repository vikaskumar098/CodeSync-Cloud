import { useEffect, useRef, useState } from "react"
import { SendHorizonal, Trash2 } from "lucide-react"
import { motion } from "framer-motion"
import { createMessageId } from "../utils/helpers"

const MAX_MESSAGE_LENGTH = 2000

function ChatPanel({ yChat, username }) {
  const [text, setText] = useState("")
  const [messages, setMessages] = useState([])
  const bottomRef = useRef(null)

  useEffect(() => {
    const updateChat = () => {
      setMessages([...yChat.toArray()])
    }

    updateChat()
    yChat.observe(updateChat)
    return () => yChat.unobserve(updateChat)
  }, [yChat])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSend = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return

    yChat.push([
      {
        id: createMessageId(),
        username,
        text: trimmed.slice(0, MAX_MESSAGE_LENGTH),
        time: new Date().toLocaleTimeString(),
      },
    ])

    setText("")
  }

  const handleDelete = (id) => {
    const allMessages = yChat.toArray()
    const index = allMessages.findIndex((msg) => msg.id === id)
    if (index === -1 || allMessages[index].username !== username) return
    yChat.delete(index, 1)
  }

  return (
    <div className="h-full flex flex-col bg-[var(--bg-editor)]">
      <div className="border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] p-5 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">Team Chat</h2>
          <p className="text-[var(--text-secondary)] text-xs mt-1">
            Real-time room communication via Yjs
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear all messages for everyone in this room?")) {
                yChat.delete(0, yChat.length)
              }
            }}
            className="text-[var(--status-error)] hover:underline text-xs font-medium"
          >
            Clear Chat
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-5 flex flex-col gap-3.5">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <p className="text-[var(--text-muted)] text-sm">
              No messages yet. Say hello to your room.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isOwnMessage = msg.username === username
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={isOwnMessage ? "ml-auto max-w-[76%]" : "mr-auto max-w-[76%]"}
            >
              <div
                className={
                  isOwnMessage
                    ? "rounded-2xl rounded-br-sm p-4 shadow-sm"
                    : "cs-panel rounded-2xl rounded-bl-sm p-4"
                }
                style={
                  isOwnMessage
                    ? { background: "var(--chat-own-bg)", color: "var(--chat-own-fg)" }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-5 mb-1.5">
                  <div>
                    <p
                      className={
                        isOwnMessage
                          ? "font-semibold text-xs"
                          : "text-[var(--accent-primary)] font-semibold text-xs"
                      }
                    >
                      {msg.username}
                    </p>
                    <span
                      className="text-[10px]"
                      style={{
                        color: isOwnMessage ? "var(--chat-own-muted)" : "var(--text-muted)",
                      }}
                    >
                      {msg.time}
                    </span>
                  </div>
                  {isOwnMessage && (
                    <button
                      type="button"
                      onClick={() => handleDelete(msg.id)}
                      aria-label="Delete message"
                      className="opacity-70 hover:opacity-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <p className="text-sm break-words leading-relaxed">{msg.text}</p>
              </div>
            </motion.div>
          )
        })}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-[var(--border-color)] bg-[var(--bg-sidebar)] p-4 flex items-center gap-3"
      >
        <input
          type="text"
          maxLength={MAX_MESSAGE_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message collaborators..."
          className="flex-1 rounded-xl cs-input px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="btn-champagne p-2.5 rounded-xl shrink-0"
        >
          <SendHorizonal size={18} />
        </button>
      </form>
    </div>
  )
}

export default ChatPanel
