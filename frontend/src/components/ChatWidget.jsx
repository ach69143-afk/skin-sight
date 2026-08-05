import { useState, useRef, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useChat } from '../context/ChatContext'

/**
 * ChatWidget — floating bottom-right chat panel for skin-health Q&A.
 * Calls POST /chat on the FastAPI backend via ChatContext.
 */
export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  
  const { messages, loading, sendMessage } = useChat()
  const location = useLocation()

  // Auto-scroll to latest message
  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open])

  // Focus input when panel opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 120)
    }
  }, [open])

  const handleSendMessage = () => {
    if (input.trim() && !loading) {
      sendMessage(input)
      setInput('')
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  if (location.pathname === '/') {
    return null
  }

  return (
    <>
      {/* ── Floating toggle button ───────────────────────────── */}
      <button
        id="chat-widget-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close chat' : 'Open skin-health chat'}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 1000,
          width: '54px',
          height: '54px',
          borderRadius: '50%',
          border: 'none',
          cursor: 'pointer',
          background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
          color: '#fff',
          fontSize: '22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(13,148,136,0.45)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)'
          e.currentTarget.style.boxShadow = '0 6px 28px rgba(13,148,136,0.6)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)'
          e.currentTarget.style.boxShadow = '0 4px 20px rgba(13,148,136,0.45)'
        }}
      >
        {open ? '✕' : '💬'}
      </button>

      {/* ── Chat panel ──────────────────────────────────────────── */}
      {open && (
        <div
          id="chat-widget-panel"
          className="chat-panel-appear"
          style={{
            position: 'fixed',
            bottom: '90px',
            right: '24px',
            zIndex: 999,
            width: '360px',
            maxHeight: '520px',
            borderRadius: '16px',
            background: '#fff',
            boxShadow: '0 8px 40px rgba(0,0,0,0.14)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid #e5e7eb',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
              padding: '14px 16px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '4px',
              }}
            >
              <span style={{ fontSize: '16px' }}>🩺</span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: '14px',
                  color: '#fff',
                  letterSpacing: '-0.01em',
                }}
              >
                Ask about skin health
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: '11px',
                color: 'rgba(255,255,255,0.82)',
                lineHeight: 1.4,
              }}
            >
              General education only — not a diagnosis of your specific result.
            </p>
          </div>

          {/* Message list */}
          <div
            id="chat-messages"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px 14px 8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '9px 13px',
                    borderRadius:
                      msg.role === 'user'
                        ? '14px 14px 4px 14px'
                        : '14px 14px 14px 4px',
                    background:
                      msg.role === 'user'
                        ? 'linear-gradient(135deg, #0d9488, #0f766e)'
                        : msg.isError
                        ? '#fef2f2'
                        : '#f3f4f6',
                    color:
                      msg.role === 'user'
                        ? '#fff'
                        : msg.isError
                        ? '#dc2626'
                        : '#1f2937',
                    fontSize: '13.5px',
                    lineHeight: 1.55,
                    border: msg.isError ? '1px solid #fee2e2' : 'none',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '9px 14px',
                    borderRadius: '14px 14px 14px 4px',
                    background: '#f3f4f6',
                    display: 'flex',
                    gap: '5px',
                    alignItems: 'center',
                  }}
                >
                  {[0, 1, 2].map((n) => (
                    <span
                      key={n}
                      className="chat-dot"
                      style={{ animationDelay: `${n * 0.18}s` }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input row */}
          <div
            style={{
              padding: '10px 12px',
              borderTop: '1px solid #f0f1f3',
              display: 'flex',
              gap: '8px',
              alignItems: 'flex-end',
              flexShrink: 0,
              background: '#fff',
            }}
          >
            <textarea
              ref={inputRef}
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a skin-health question…"
              rows={1}
              disabled={loading}
              style={{
                flex: 1,
                resize: 'none',
                border: '1.5px solid #e5e7eb',
                borderRadius: '10px',
                padding: '8px 11px',
                fontSize: '13.5px',
                fontFamily: 'inherit',
                color: '#111827',
                background: loading ? '#f9fafb' : '#fff',
                outline: 'none',
                transition: 'border-color 0.15s',
                lineHeight: 1.5,
                maxHeight: '100px',
                overflowY: 'auto',
              }}
              onFocus={(e) =>
                (e.target.style.borderColor = '#0d9488')
              }
              onBlur={(e) =>
                (e.target.style.borderColor = '#e5e7eb')
              }
            />
            <button
              id="chat-send-btn"
              onClick={handleSendMessage}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              style={{
                flexShrink: 0,
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                border: 'none',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                background:
                  loading || !input.trim()
                    ? '#e5e7eb'
                    : 'linear-gradient(135deg, #0d9488, #0f766e)',
                color: loading || !input.trim() ? '#9ca3af' : '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '17px',
                transition: 'background 0.15s, transform 0.1s',
              }}
              onMouseEnter={(e) => {
                if (!loading && input.trim())
                  e.currentTarget.style.transform = 'scale(1.08)'
              }}
              onMouseLeave={(e) =>
                (e.currentTarget.style.transform = 'scale(1)')
              }
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  )
}
