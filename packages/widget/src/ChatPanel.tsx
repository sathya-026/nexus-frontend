import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { MarkdownMessage } from "./MarkdownMessage";
import type { ChatMessage, ChatPanelProps } from "./types";
import { ButtonWithIcon } from "./components/ButtonWithIcon";

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator({ color, agentName }: { color: string; agentName: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <div style={{
        background: color, flexShrink: 0,
        width: 28, height: 28, borderRadius: "50%",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: 12, fontWeight: 600, marginTop: 2,
      }}>
        {agentName[0].toUpperCase()}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, paddingTop: 10 }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{
            display: "block", width: 6, height: 6, borderRadius: "50%",
            background: color, opacity: 0.55,
            animation: `nexusBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({
  msg, primaryColor, agentName,
}: {
  msg: ChatMessage; primaryColor: string; agentName: string;
}) {
  if (!msg.content) return null;

  if (msg.role === "user") {
    return (
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{
          background: primaryColor,
          maxWidth: "75%",
          padding: "10px 16px",
          borderRadius: "18px",
          borderBottomRightRadius: 4,
          color: "#fff",
          fontSize: 14,
          lineHeight: 1.65,
          wordBreak: "break-word",
        }}>
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <div style={{
        background: primaryColor, flexShrink: 0,
        width: 28, height: 28, borderRadius: "50%",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: 12, fontWeight: 600, marginTop: 2,
      }}>
        {agentName[0].toUpperCase()}
      </div>
      <div style={{
        flex: 1, minWidth: 0,
        fontSize: 14, lineHeight: 1.65, paddingTop: 2,
        color: "var(--nx-text)",
      }}>
        <MarkdownMessage content={msg.content} />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function ChatPanel({
  agentName,
  messages,
  isLoading,
  error,
  primaryColor,
  welcomeMessage,
  onSend,
  onRetry,
  onStartNewChat,
  onClose,
  isFullView,
  onToggleFullView,
}: ChatPanelProps & { isFullView: boolean; onToggleFullView: () => void }) {
  const [draft, setDraft] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [hoveredBtn, setHoveredBtn] = useState<string | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isInitial = messages.length === 0;
  const canSend = !!draft.trim() && !isLoading;

  useEffect(() => {
    if (!isInitial) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isInitial]);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 120);
  };

  const submit = () => {
    if (!canSend) return;
    onSend(draft);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  // ── Style helpers ──────────────────────────────────────────────────────────

  const ctrlBtn = (id: string): CSSProperties => ({
    padding: 8,
    background: hoveredBtn === id ? "var(--nx-surface)" : "transparent",
    border: "none",
    borderRadius: 8,
    color: "var(--nx-text-muted)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "background 0.15s",
  });

  // ── Shared input box — rendered in both welcome and chat screens ───────────

  const inputBox = (
    <div style={{
      position: "relative",
      width: "100%",
      maxWidth: isFullView ? 720 : "none",
      margin: "0 auto",
    }}>
      <textarea
        ref={inputRef}
        rows={1}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          e.target.style.height = "auto";
          e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
        }}
        onKeyDown={handleKey}
        onFocus={() => setInputFocused(true)}
        onBlur={() => setInputFocused(false)}
        placeholder="Type a message…"
        disabled={isLoading}
        style={{
          display: "block",
          width: "100%",
          boxSizing: "border-box",
          resize: "none",
          minHeight: 44,
          maxHeight: 100,
          overflowY: "auto",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          padding: "10px 52px 10px 14px",
          border: `1px solid ${inputFocused ? primaryColor : "var(--nx-border)"}`,
          borderRadius: 12,
          background: "var(--nx-bg)",
          color: "var(--nx-text)",
          fontSize: 14,
          fontFamily: "inherit",
          outline: "none",
          boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
          transition: "border-color 0.15s",
          opacity: isLoading ? 0.4 : 1,
        }}
      />
      <button
        onClick={submit}
        disabled={!canSend}
        aria-label="Send message"
        style={{
          position: "absolute",
          right: 6, bottom: 6,
          width: 32, height: 32,
          borderRadius: 8,
          border: "none",
          background: canSend ? primaryColor : "var(--nx-surface)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: canSend ? "pointer" : "not-allowed",
          opacity: canSend ? 1 : 0.4,
          transition: "background 0.15s",
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
          fill={canSend ? "white" : "var(--nx-text-muted)"} viewBox="0 0 16 16"
        >
          <path fillRule="evenodd" d="M8 12a.5.5 0 0 0 .5-.5V5.707l2.146 2.147a.5.5 0 0 0 .708-.708l-3-3a.5.5 0 0 0-.708 0l-3 3a.5.5 0 1 0 .708.708L7.5 5.707V11.5a.5.5 0 0 0 .5.5" />
        </svg>
      </button>
    </div>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{`
        @keyframes nexusBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40%            { transform: translateY(-5px); }
        }
        @keyframes nexusFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div
        role="dialog"
        aria-label={`${agentName} chat`}
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >

        {/* ── Header (widget mode) ──────────────────────────────────────────── */}
        {!isFullView && (
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            flexShrink: 0,
            background: "var(--nx-bg)",
            borderBottom: "1px solid var(--nx-border)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%",
                background: "var(--nx-text)", opacity: 0.4,
              }} />
              <span style={{ color: primaryColor, fontSize: 14, fontWeight: 500 }}>
                {agentName}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ButtonWithIcon key="btn-expand" onClick={onToggleFullView} type="expand" />
              <ButtonWithIcon key="btn-close" onClick={onClose} type="close" />
            </div>
          </div>
        )}

        {/* ── Full-view floating controls ───────────────────────────────────── */}
        {isFullView && (
          <div style={{
            position: "absolute", top: 16, right: 16,
            display: "flex", alignItems: "center", gap: 8, zIndex: 10,
          }}>
            <button
              onClick={onToggleFullView}
              aria-label="Exit full view"
              onMouseEnter={() => setHoveredBtn("shrink")}
              onMouseLeave={() => setHoveredBtn(null)}
              style={ctrlBtn("shrink")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            </button>
            <button
              onClick={onClose}
              aria-label="Close"
              onMouseEnter={() => setHoveredBtn("close-full")}
              onMouseLeave={() => setHoveredBtn(null)}
              style={ctrlBtn("close-full")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* ── Welcome screen (no messages) ──────────────────────────────────── */}
        {isInitial && (
          <div style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: isFullView ? "60px 40px 48px" : "32px 20px 24px",
            animation: "nexusFadeUp 0.25s ease",
          }}>

            {/* Avatar */}
            <div style={{
              width: isFullView ? 72 : 60,
              height: isFullView ? 72 : 60,
              borderRadius: 18,
              background: primaryColor,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: isFullView ? 28 : 24,
              fontWeight: 700,
              marginBottom: 22,
              boxShadow: "0 8px 28px rgba(0,0,0,0.15)",
            }}>
              {agentName[0].toUpperCase()}
            </div>

            {/* Greeting */}
            <h2 style={{
              margin: "0 0 10px",
              fontSize: isFullView ? 32 : 22,
              fontWeight: 700,
              color: "var(--nx-text)",
              textAlign: "center",
              letterSpacing: "-0.4px",
              lineHeight: 1.2,
            }}>
              Hi, I'm {agentName} 👋
            </h2>

            {/* Welcome message */}
            <p style={{
              margin: "0 0 36px",
              fontSize: isFullView ? 16 : 14,
              color: "var(--nx-text-muted)",
              textAlign: "center",
              lineHeight: 1.7,
              maxWidth: isFullView ? 500 : 260,
            }}>
              {welcomeMessage}
            </p>

            {/* Input centered here in welcome mode */}
            <div style={{ width: "100%", maxWidth: isFullView ? 640 : "none" }}>
              {inputBox}
            </div>

            <p style={{
              margin: "10px 0 0",
              fontSize: 11,
              color: "var(--nx-text-muted)",
              opacity: 0.5,
            }}>
              Enter to send · Shift+Enter for new line
            </p>
          </div>
        )}

        {/* ── Chat screen (has messages) ────────────────────────────────────── */}
        {!isInitial && (
          <>
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              style={{ flex: 1, overflowY: "auto", minHeight: 0, background: "var(--nx-bg)" }}
            >
              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                padding: 8,
                maxWidth: isFullView ? 720 : "none",
                margin: "0 auto",
              }}>
                {messages.map((msg, i) => {
                  const prev = messages[i - 1];
                  const showDivider = i > 0 && prev.role === "assistant" && msg.role === "user";
                  return (
                    <Fragment key={msg.id}>
                      {showDivider && (
                        <hr style={{
                          border: "none",
                          borderTop: "1px solid var(--nx-border)",
                          margin: "8px 0",
                        }} />
                      )}
                      <MessageBubble msg={msg} primaryColor={primaryColor} agentName={agentName} />
                    </Fragment>
                  );
                })}

                {isLoading && <TypingIndicator color={primaryColor} agentName={agentName} />}

                {error && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "12px 14px",
                      border: "1px solid color-mix(in srgb, var(--nx-error) 28%, transparent)",
                      borderRadius: 12,
                      background: "color-mix(in srgb, var(--nx-error) 7%, var(--nx-bg))",
                      color: "var(--nx-text)",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: "color-mix(in srgb, var(--nx-error) 14%, transparent)",
                        color: "var(--nx-error)",
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    >
                      !
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{
                        margin: 0,
                        fontSize: 13,
                        lineHeight: 1.5,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}>
                        {error.message}
                      </p>
                      {error.requestId && (
                        <p style={{
                          margin: "5px 0 0",
                          color: "var(--nx-text-muted)",
                          fontSize: 11,
                        }}>
                          Ref: {error.requestId}
                        </p>
                      )}
                      {(error.retryable === true || error.code === "too_long") && (
                        <div style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 8,
                          marginTop: 10,
                        }}>
                          {error.retryable === true && (
                            <button
                              onClick={onRetry}
                              style={{
                                padding: "6px 11px",
                                border: "none",
                                borderRadius: 7,
                                background: primaryColor,
                                color: "#fff",
                                fontFamily: "inherit",
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Try again
                            </button>
                          )}
                          {error.code === "too_long" && (
                            <button
                              onClick={onStartNewChat}
                              style={{
                                padding: "6px 11px",
                                border: "1px solid var(--nx-border)",
                                borderRadius: 7,
                                background: "var(--nx-bg)",
                                color: "var(--nx-text)",
                                fontFamily: "inherit",
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Start a new chat
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            </div>

            {/* Scroll-to-bottom button */}
            {showScrollBtn && (
              <button
                onClick={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
                aria-label="Scroll to bottom"
                style={{
                  position: "absolute",
                  bottom: 90, left: "50%",
                  transform: "translateX(-50%)",
                  width: 30, height: 30,
                  borderRadius: "50%",
                  background: "var(--nx-bg)",
                  border: "1px solid var(--nx-border)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--nx-text)",
                  opacity: 0.85,
                  zIndex: 5,
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 5v14M5 12l7 7 7-7" />
                </svg>
              </button>
            )}

            {/* Input pinned to bottom in chat mode */}
            <div style={{
              flexShrink: 0,
              background: "var(--nx-bg)",
              borderTop: isFullView ? "none" : "1px solid var(--nx-border)",
              padding: isFullView ? "0 10px 20px" : "10px 10px 12px",
            }}>
              {inputBox}
            </div>
          </>
        )}

      </div>
    </>
  );
}