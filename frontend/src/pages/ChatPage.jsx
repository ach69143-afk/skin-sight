import React, { useRef, useEffect, useState } from 'react';
import { useChat } from '../context/ChatContext';

export default function ChatPage() {
  const { messages, loading, sendMessage, result } = useChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = () => {
    if (input.trim() && !loading) {
      sendMessage(input);
      setInput('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="max-w-4xl h-full flex flex-col" style={{ height: 'calc(100vh - 120px)' }}>
      <div className="mb-6 shrink-0">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Ask Chatbot</h1>
        <p className="text-gray-500">
          Ask general skin-health questions. {result && "Your active analysis is used as context."}
        </p>
      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
        <div className="bg-[#0b2540] text-white py-3 px-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-lg">💬</span>
            <span className="font-semibold text-sm">Skin Sight Assistant</span>
          </div>
          <span className="text-xs text-blue-200">General education only</span>
        </div>

        <div className="flex-1 p-5 overflow-y-auto bg-[#f7f8fa] flex flex-col gap-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <span className="text-4xl mb-3">👋</span>
              <p className="text-sm">Hi! How can I help you today?</p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm
                  ${
                    msg.role === 'user'
                      ? 'bg-[#0b2540] text-white rounded-tr-sm'
                      : msg.isError
                      ? 'bg-red-50 text-red-700 border border-red-200 rounded-tl-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-tl-sm'
                  }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 p-4 rounded-xl rounded-tl-sm flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#164176] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#164176] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#164176] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-gray-200 shrink-0">
          <div className="flex gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question..."
              className="flex-1 resize-none bg-gray-50 border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#164176] focus:border-[#164176]"
              rows={2}
              disabled={loading}
            />
            <button
              onClick={handleSendMessage}
              disabled={loading || !input.trim()}
              className="px-6 py-2 bg-[#0b2540] text-white rounded-lg font-medium hover:bg-[#10335c] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
