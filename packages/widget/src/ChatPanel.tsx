// packages/widget/src/ChatPanel.tsx
import { useEffect, useRef, useState, KeyboardEvent } from "react";
import type { ChatMessage } from "./useChat";

interface Props {
  messages:       ChatMessage[];
  isLoading:      boolean;
  error:          string | null;
  welcomeMessage: string;
  primaryColor:   string;
  agentName:      string;
  onSend:         (text: string) => void;
  onClose:        () => void;
  onReset:        () => void;
}

// Typing indicator — three dots bouncing in sequence
function TypingIndicator({ color }: { color: string }) {
  return (
    <div className="flex items-end gap-1 px-3 py-2.5 rounded-2xl rounded-bl-sm w-fit
                    bg-[rgba(255,255,255,0.06)]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 6, height: 6, borderRadius: "50%",
            background: color, opacity: 0.6,
            animation: `nexusBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

function MessageBubble({
  msg,
  primaryColor,
}: {
  msg: ChatMessage;
  primaryColor: string;
}) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        style={isUser ? { background: primaryColor } : undefined}
        className={`max-w-[82%] px-3 py-2.5 rounded-2xl text-sm leading-relaxed
                    ${isUser
                      ? "text-white rounded-br-sm"
                      : "bg-[rgba(255,255,255,0.06)] text-[rgba(255,255,255,0.8)] rounded-bl-sm"
                    }`}
      >
        {msg.content}
      </div>
    </div>
  );
}

export function ChatPanel({
  messages, isLoading, error, welcomeMessage,
  primaryColor, agentName, onSend, onClose, onReset,
}: Props) {
  const [draft,       setDraft]       = useState("");
  const bottomRef                     = useRef<HTMLDivElement>(null);
  const inputRef                      = useRef<HTMLTextAreaElement>(null);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Auto-focus input when panel opens
  useEffect(() => { inputRef.current?.focus(); }, []);

  const submit = () => {
    if (!draft.trim() || isLoading) return;
    onSend(draft);
    setDraft("");
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <>
      {/* Inject keyframe animation once */}
      <style>{`
        @keyframes nexusBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40%            { transform: translateY(-5px); }
        }
      `}</style>

      <div
        style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
        className="flex flex-col overflow-hidden rounded-2xl shadow-2xl
                   border border-[rgba(255,255,255,0.08)]"
        role="dialog"
        aria-label={`${agentName} chat`}
      >
        {/* ── Header ──────────────────────────────────────────── */}
        <div
          style={{ background: primaryColor }}
          className="flex items-center justify-between px-4 py-3 shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-white/40" />
            <span className="text-white text-sm font-medium">{agentName}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onReset}
              aria-label="Start new conversation"
              className="p-1.5 rounded-full text-white/60 hover:text-white
                         hover:bg-white/15 transition-colors"
            >
              {/* Restart icon */}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                <path d="M3 3v5h5"/>
              </svg>
            </button>
            <button
              onClick={onClose}
              aria-label="Close chat"
              className="p-1.5 rounded-full text-white/60 hover:text-white
                         hover:bg-white/15 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Messages ────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3
                        bg-[#0d0d1a]"
             style={{ minHeight: 0 }}>

          {/* Welcome message */}
          {messages.length === 0 && (
            <div className="flex justify-start">
              <div className="max-w-[82%] px-3 py-2.5 rounded-2xl rounded-bl-sm
                              bg-[rgba(255,255,255,0.06)] text-sm
                              text-[rgba(255,255,255,0.8)] leading-relaxed">
                {welcomeMessage}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} primaryColor={primaryColor} />
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <TypingIndicator color={primaryColor} />
            </div>
          )}

          {error && (
            <div className="text-center text-xs text-red-400/70 py-1">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* ── Input ───────────────────────────────────────────── */}
        <div className="px-3 py-3 bg-[#0d0d1a] border-t border-[rgba(255,255,255,0.06)]
                        flex items-end gap-2 shrink-0">
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Type a message…"
            disabled={isLoading}
            style={{ resize: "none", maxHeight: 100, overflowY: "auto" }}
            className="flex-1 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)]
                       rounded-xl px-3 py-2.5 text-sm text-white/80 placeholder-white/25
                       focus:outline-none focus:border-[rgba(255,255,255,0.18)]
                       transition-colors disabled:opacity-40"
          />
          <button
            onClick={submit}
            disabled={!draft.trim() || isLoading}
            aria-label="Send message"
            style={{ background: draft.trim() && !isLoading ? primaryColor : undefined }}
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center
                       bg-[rgba(255,255,255,0.08)] transition-colors
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 stroke="white" strokeWidth="2" strokeLinecap="round">
              <path d="m22 2-7 20-4-9-9-4Z"/>
              <path d="M22 2 11 13"/>
            </svg>
          </button>
        </div>

      </div>
    </>
  );
}