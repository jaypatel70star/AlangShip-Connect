import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const QUICK_PROMPTS = [
  'How do I reserve a Spring-Tide beaching slot?',
  'How does live bidding & MoA work?',
  'How do I rent a vessel or check HKC?',
  'How is brokerage calculated in ₹?',
];

const renderFormattedSegments = (line) => {
  const parts = String(line || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} style={{ color: 'var(--gold-400)', fontWeight: 700 }}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
};

const renderChatMessage = (text) => {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} style={{ height: 6 }} />;
    }
    if (/^[-*•]\s+/.test(trimmed)) {
      return (
        <div key={i} className="chatbot-md-bullet">
          <span className="chatbot-md-dot">•</span>
          <span>{renderFormattedSegments(trimmed.replace(/^[-*•]\s+/, ''))}</span>
        </div>
      );
    }
    return (
      <div key={i} className="chatbot-md-line">
        {renderFormattedSegments(line)}
      </div>
    );
  });
};

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'model',
  text: 'Welcome to AlangShip Connect. Ask me anything about exploring ships, ₹/LDT offers, MoA contracts, brokerage calculation, or troubleshooting.',
};

const AiSupportChatbot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactionId, setInteractionId] = useState(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(0, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const data = await apiRequest('/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          previousInteractionId: interactionId,
        }),
      });

      if (data.interactionId) {
        setInteractionId(data.interactionId);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply || 'I could not generate a response. Please try asking again.',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: `Sorry, I ran into a connection issue: ${err.message}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="chatbot-anchor no-print">
      <AnimatePresence>
        {open && (
          <motion.section
            className="chatbot-window"
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-label="AlangShip AI Concierge"
          >
            {/* Header */}
            <div className="chatbot-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="chatbot-avatar">
                  <Bot size={18} />
                </span>
                <div>
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '1.08rem', lineHeight: 1.1 }}>
                    AlangShip AI Concierge
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gold-400)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span className="chatbot-status-dot" /> Gemini Assistant • Ready to Help
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-ghost btn-sm"
                style={{ padding: 6 }}
                aria-label="Close AI assistant"
              >
                <X size={16} />
              </button>
            </div>

            {/* Message Thread */}
            <div ref={listRef} className="chatbot-messages">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chatbot-bubble ${msg.role === 'user' ? 'chatbot-bubble--user' : 'chatbot-bubble--ai'}`}
                >
                  {msg.role === 'user' ? msg.text : renderChatMessage(msg.text)}
                </div>
              ))}

              {loading && (
                <div className="chatbot-bubble chatbot-bubble--ai" style={{ opacity: 0.8 }}>
                  Thinking...
                </div>
              )}

              {messages.length <= 1 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="chatbot-chip"
                      onClick={() => sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSubmit} className="chatbot-input-row">
              <input
                type="text"
                className="form-input"
                style={{ padding: '9px 13px', fontSize: '0.86rem' }}
                placeholder="Ask for help or guidance..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{ padding: '9px 13px', flexShrink: 0 }}
                disabled={loading || !input.trim()}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom-Right Floating Launcher Pill */}
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="chatbot-launcher"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        aria-label={open ? 'Close AI help assistant' : 'Open AI help assistant'}
      >
        {open ? <X size={20} /> : <Sparkles size={18} />}
        <span>{open ? 'Close' : 'AI Help'}</span>
      </motion.button>
    </div>
  );
};

export default AiSupportChatbot;
