import { createContext, useContext, useState, useRef, useCallback } from 'react';

const CHAT_API_URL = 'http://localhost:8000/chat';

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const [result, setResult] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: "Hi! I'm your skin-health education assistant. Ask me anything about skin cancer, dermatology, or the ABCDE rule.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);

  const sendMessage = useCallback(async (text) => {
    const trimmed = text.trim();
    if (!trimmed || inFlightRef.current) return;

    inFlightRef.current = true;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    let chatResult = null;
    if (result) {
      chatResult = {
        p_malignant: result.p_malignant,
        subtype: result.subtype_name || result.subtype_code || 'Unknown',
        subtype_confidence: result.subtype_confidence,
        risk_level: result.risk_level
      };
    }

    try {
      const res = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, result: chatResult }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errMsg =
          res.status === 429
            ? 'The assistant is a bit busy right now — please try again in a moment.'
            : data?.detail || 'Something went wrong. Please try again in a moment.';
        setMessages((prev) => [
          ...prev,
          { role: 'bot', text: errMsg, isError: true },
        ]);
        return;
      }

      setMessages((prev) => [...prev, { role: 'bot', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Unable to reach the chatbot. Please make sure the backend is running.',
          isError: true,
        },
      ]);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [result]);

  return (
    <ChatContext.Provider
      value={{
        result,
        setResult,
        messages,
        setMessages,
        loading,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
