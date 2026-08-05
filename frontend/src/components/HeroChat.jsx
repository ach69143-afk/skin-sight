import { useState, useRef, useEffect } from 'react'
import { useChat } from '../context/ChatContext'

export default function HeroChat() {
  const [input, setInput] = useState('')
  const { messages, loading, sendMessage } = useChat()
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const isExpanded = messages.length > 1

  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isExpanded])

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

  return (
    <div className={`w-full max-w-3xl mx-auto transition-all duration-500 ease-in-out ${isExpanded ? 'h-[500px] flex flex-col mt-4' : 'mt-8'}`}>
      {isExpanded && (
        <div className="flex-1 overflow-y-auto mb-4 bg-white/60 backdrop-blur-md rounded-2xl border border-teal-100/50 p-6 shadow-sm flex flex-col gap-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] px-5 py-3.5 ${
                  msg.role === 'user'
                    ? 'rounded-t-2xl rounded-l-2xl rounded-br-sm bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-md'
                    : msg.isError
                    ? 'rounded-t-2xl rounded-r-2xl rounded-bl-sm bg-red-50 text-red-600 border border-red-100'
                    : 'rounded-t-2xl rounded-r-2xl rounded-bl-sm bg-white text-gray-800 border border-gray-100 shadow-sm'
                }`}
                style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '15px', lineHeight: 1.6 }}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-t-2xl rounded-r-2xl rounded-bl-sm bg-white border border-gray-100 px-5 py-4 flex gap-1.5 items-center shadow-sm">
                {[0, 1, 2].map((n) => (
                  <span key={n} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${n * 0.15}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      <div className="relative shrink-0">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about skin health..."
          rows={1}
          disabled={loading}
          className="w-full resize-none border-2 border-gray-200 rounded-2xl pl-6 pr-14 py-4 text-lg bg-white shadow-sm focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all"
          style={{ 
            maxHeight: '150px', 
            overflowY: 'auto',
            lineHeight: '1.5'
          }}
        />
        <button
          onClick={handleSendMessage}
          disabled={loading || !input.trim()}
          className={`absolute right-3 bottom-3 w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all ${
            loading || !input.trim()
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-br from-teal-500 to-teal-600 text-white hover:scale-105 shadow-md cursor-pointer'
          }`}
          aria-label="Send message"
        >
          ➤
        </button>
        <p className={`text-center text-xs text-gray-400 transition-opacity duration-300 ${isExpanded ? 'opacity-0 h-0 overflow-hidden' : 'opacity-100 mt-3'}`}>
          General education only — not a diagnosis of your specific result.
        </p>
      </div>
    </div>
  )
}
