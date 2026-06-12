// packages/widget/src/ChatPanel.tsx
import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MarkdownMessage } from "./MarkdownMessage";
import type { ChatMessage, ChatPanelProps } from "./types";

function TypingIndicator({ color, agentName }: { color: string; agentName: string }) {
  return (
    <div className="flex items-start gap-3">
      <div
        style={{ background: color, flexShrink: 0 }}
        className="w-7 h-7 rounded-full flex items-center justify-center
                   text-white text-xs font-semibold mt-0.5"
      >
        {agentName[0].toUpperCase()}
      </div>
      <div className="flex items-end gap-1 pt-2.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              display: "block",
              width: 6, height: 6,
              borderRadius: "50%",
              background: color,
              opacity: 0.55,
              animation: `nexusBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  msg,
  primaryColor,
  agentName,
}: {
  msg: ChatMessage;
  primaryColor: string;
  agentName: string;
}) {
  const isUser = msg.role === "user";
  if (!msg.content) return <Fragment />;
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div
          style={{ background: primaryColor }}
          className="max-w-[75%] px-4 py-2.5 rounded-2xl rounded-br-sm
                     text-white text-sm leading-relaxed"
        >
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      {/* Avatar */}
      <div
        style={{ background: primaryColor, flexShrink: 0 }}
        className="w-7 h-7 rounded-full flex items-center justify-center
                   text-white text-xs font-semibold mt-0.5"
      >
        {agentName[0].toUpperCase()}
      </div>
      {/* Bubble-free content */}
      <div
        style={{ color: "var(--nx-text)" }}
        className="flex-1 text-sm leading-relaxed pt-0.5 min-w-0"
      >
        <MarkdownMessage content={msg.content} />
      </div>
    </div>
  );
}

export function ChatPanel({
  agentName,
  messages,
  isLoading,
  error,
  primaryColor,
  welcomeMessage,
  onSend,
  onClose,
  isFullView,
  onToggleFullView,
}: ChatPanelProps & { isFullView: boolean; onToggleFullView: () => void }) {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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
      <style>{`
        @keyframes nexusBounce {
          0%, 80%, 100% { transform: translateY(0); }
          40%            { transform: translateY(-5px); }
        }
        button {
          cursor: pointer;
        }
      `}</style>

      <div
        style={{
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
          background: "var(--nx-bg)",
          borderColor: isFullView ? "none" : "var(--nx-border)",
        }}
        className={`flex flex-col overflow-hidden shadow-2xl h-full ${isFullView ? "" : "rounded-2xl border"
          }`}
        role="dialog"
        aria-label={`${agentName} chat`}
      >
        {/* Header — hidden in full view */}
        {!isFullView && (
          <div
            style={{ background: "var(--nx-bg)", borderBottom: "1px solid var(--nx-border)" }}
            className="flex items-center justify-between px-4 py-3 shrink-0"
          >
            <div className="flex items-center gap-2.5">
              <div className={"w-2 h-2 rounded-full bg-[var(--nx-text)]/40"} />
              <span style={{ color: primaryColor }} className="text-sm font-medium">{agentName}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={onToggleFullView}
                aria-label="Expand to full view"
                className="nexus-ctrl-btn p-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              </button>
              <button
                onClick={onClose}
                aria-label="Close chat"
                className="nexus-ctrl-btn p-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {isFullView && (
          <div className="absolute top-4 right-4 flex items-center gap-2" style={{ zIndex: 10 }}>
            <button
              onClick={onToggleFullView}
              aria-label="Exit full view"
              className="nexus-ctrl-btn p-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            </button>
            <button
              onClick={onClose}
              aria-label="Close chat"
              className="nexus-ctrl-btn p-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto"
          style={{ minHeight: 0, background: "var(--nx-bg)" }}>
          <div className="space-y-3 p-2"
            style={isFullView ? { maxWidth: 720, margin: "0 auto" } : undefined}
          >
            {messages.length === 0 && (
              <div className="flex items-start gap-3">
                <div
                  style={{ background: primaryColor, flexShrink: 0 }}
                  className="w-7 h-7 rounded-full flex items-center justify-center
                   text-white text-xs font-semibold mt-0.5"
                >
                  {agentName[0].toUpperCase()}
                </div>
                <p style={{ color: "var(--nx-text)" }} className="flex-1 text-sm leading-relaxed pt-0.5">
                  {welcomeMessage}
                </p>
              </div>
            )}

            {messages.map((msg, i) => {
              const prev = messages[i - 1];
              // Separator between an assistant reply and the next user message
              const showDivider = i > 0 && prev.role === "assistant" && msg.role === "user";
              return (
                <Fragment key={msg.id}>
                  {showDivider && (
                    <hr style={{ border: "none", borderTop: "1px solid var(--nx-border)", margin: "1rem 0" }} />
                  )}
                  <MessageBubble msg={msg} primaryColor={primaryColor} agentName={agentName} />
                </Fragment>
              );
            })}

            {isLoading && <TypingIndicator color={primaryColor} agentName={agentName} />}

            {error && (
              <p className="text-center text-xs py-1" style={{ color: "var(--nx-error)" }}>
                {error}
              </p>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        <div
          style={{
            background: "var(--nx-bg)",
            borderColor: isFullView ? "none" : "var(--nx-border)",
          }}
          className={`${!isFullView && 'border-t'} shrink-0 px-2.5`}
        >
          <div
            className="relative w-full mx-auto flex items-center shadow rounded-xl"
            style={{ maxWidth: isFullView ? 720 : "none", marginBottom: isFullView ? 20 : 12, marginTop: isFullView ? 0 : 10 }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);

                // auto-grow
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
              }}
              onKeyDown={handleKey}
              placeholder="Type a message…"
              disabled={isLoading}
              style={{
                resize: "none",
                minHeight: 44,
                maxHeight: 100,
                overflowY: "auto",
                paddingRight: 52, // room for send button
              }}
              className="nexus-input w-full border rounded-xl px-3 py-2.5 text-sm
                 transition-colors disabled:opacity-40"
            />

            <button
              onClick={submit}
              disabled={!draft.trim() || isLoading}
              aria-label="Send message"
              style={{
                position: "absolute",
                right: 6,
                bottom: 6,
                background: draft.trim() && !isLoading
                  ? primaryColor
                  : "var(--nx-surface)",
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center
                 transition-colors disabled:opacity-40
                 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill={draft.trim() && !isLoading ? "white" : "var(--nx-text-muted)"} viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M8 12a.5.5 0 0 0 .5-.5V5.707l2.146 2.147a.5.5 0 0 0 .708-.708l-3-3a.5.5 0 0 0-.708 0l-3 3a.5.5 0 1 0 .708.708L7.5 5.707V11.5a.5.5 0 0 0 .5.5" />
              </svg>
              {/* <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke={draft.trim() && !isLoading ? "white" : "var(--nx-text-muted)"}
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg> */}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}