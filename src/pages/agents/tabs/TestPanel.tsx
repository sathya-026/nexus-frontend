// src/features/agents/tabs/TestPanel.tsx
//
// "Test" tab inside AgentDetail.
// Renders a faithful replica of the published widget chat UI so developers
// can verify agent behaviour without leaving the dashboard.
//
// Usage inside AgentDetail (add alongside the existing tab imports):
//
//   import { TestPanel } from "./tabs/TestPanel";
//
//   // In the tab list:
//   { id: "test", label: "Test" }
//
//   // In the tab pane switch:
//   case "test":
//     return (
//       <TestPanel
//         agentId={agent.id}
//         apiKey={agent.apiKey}          // the org's API key
//         apiBaseUrl={agent.apiBaseUrl}  // e.g. "http://localhost:3001/api/v1"
//         agentName={agent.name}
//         welcomeMessage={agent.welcomeMessage ?? "Hi! How can I help you today?"}
//         primaryColor={agent.primaryColor ?? "#6366f1"}
//       />
//     );

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTestChat, type ChatMessage } from "../../../hooks/useTestChat";

import { useOutletContext } from "react-router-dom";
import type { Agent } from "../../../types";
import MarkdownRenderer from "../../../components/widget/MarkdownRenderer";

// ---------------------------------------------------------------------------
// Sub-components (mirrors widget internals exactly)
// ---------------------------------------------------------------------------

function TypingIndicator({ color }: { color: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 4,
        padding: "10px 12px",
        borderRadius: "16px 16px 16px 4px",
        width: "fit-content",
        background: "rgba(255,255,255,0.06)",
      }}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: color,
            opacity: 0.6,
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
  if (!msg.content) return <></>;
  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
      }}
    >
      <div
        style={{
          maxWidth: "82%",
          padding: "10px 12px",
          borderRadius: isUser
            ? "16px 16px 4px 16px"
            : "16px 16px 16px 4px",
          fontSize: 14,
          lineHeight: 1.55,
          background: isUser ? primaryColor : "rgba(255,255,255,0.06)",
          color: isUser ? "#fff" : "rgba(255,255,255,0.82)",       
        }}
      >
        <MarkdownRenderer content={msg.content} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type Ctx = { agent: Agent };

export function TestPanel() {
  const { agent } = useOutletContext<Ctx>();
  const { id: agentId, name: agentName } = agent;
  const { welcomeMessage = "Hi! How can I help you today?", primaryColor } = agent.widgetConfig;
  const { messages, isLoading, historyLoading, error, conversationId, send, cancel } =
    useTestChat({ agentId, orgId: agent.orgId });

  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Cancel any in-flight stream when this tab unmounts
  useEffect(() => () => cancel(), [cancel]);

  const submit = () => {
    if (!draft.trim() || isLoading) return;
    send(draft);
    setDraft("");
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  // Auto-resize textarea
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
  };

  return (
    <>
      {/* ── Keyframes (injected once) ───────────────────────── */}
      <style>{`
        @keyframes nexusBounce {
          0%, 80%, 100% { transform: translateY(0);   }
          40%           { transform: translateY(-5px); }
        }
        @keyframes nexusFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0);   }
        }
        .nexus-send-btn:hover:not(:disabled) {
          filter: brightness(1.1);
        }
        .nexus-icon-btn:hover {
          background: rgba(255,255,255,0.15) !important;
          color: #fff !important;
        }
        .nexus-input:focus {
          outline: none;
          border-color: rgba(255,255,255,0.22) !important;
        }
      `}</style>

      {/* ── Page layout: left info + right chat preview ─────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 400px",
          gap: 32,
          alignItems: "start",
          padding: "32px 0",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* ── Left column: session metadata ─────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Header */}
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 600,
                color: "var(--color-text-primary, #f1f1f5)",
              }}
            >
              Test Agent
            </h2>
            <p
              style={{
                margin: "6px 0 0",
                fontSize: 14,
                color: "var(--color-text-secondary, rgba(255,255,255,0.45))",
                maxWidth: 420,
                lineHeight: 1.6,
              }}
            >
              Send messages to your agent exactly as an end-user would.
              This uses the same streaming endpoint as the embeddable widget.
            </p>
          </div>

          {/* Session info card */}
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.03)",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.3)",
              }}
            >
              Session
            </p>

            <MetaRow label="Agent ID" value={agentId} mono />
            <MetaRow label="Status" value={
              isLoading ? "● Streaming…" : conversationId ? "● Active" : "● Idle"
            } statusColor={
              isLoading ? "#f59e0b" : conversationId ? "#34d399" : "rgba(255,255,255,0.3)"
            } />
            {conversationId && (
              <MetaRow label="Conversation" value={conversationId} mono />
            )}

            {/* <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 14 }}>
              <button
                onClick={reset}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: "transparent",
                  color: "rgba(255,255,255,0.5)",
                  fontSize: 13,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "#fff";
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.25)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.5)";
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.1)";
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                New session
              </button>
            </div> */}
          </div>

          {/* Tips */}
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.06)",
              background: "rgba(255,255,255,0.02)",
              padding: "16px 20px",
            }}
          >
            <p
              style={{
                margin: "0 0 10px",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.25)",
              }}
            >
              Tips
            </p>
            {[
              "Press Enter to send, Shift+Enter for a new line.",
              "Each session keeps a unique ID — `New session` resets it.",
              "Streaming tokens appear in real-time, same as the live widget.",
              "Close this tab mid-stream to cancel the active request.",
            ].map((tip, i) => (
              <p
                key={i}
                style={{
                  margin: "0 0 6px",
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.35)",
                }}
              >
                {tip}
              </p>
            ))}
          </div>
        </div>

        {/* ── Right column: chat widget preview ─────────────── */}
        <div
          style={{
            position: "sticky",
            top: 24,
            animation: "nexusFadeUp 0.3s ease both",
          }}
        >
          {/* Label */}
          <p
            style={{
              margin: "0 0 10px",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.25)",
            }}
          >
            Widget preview
          </p>

          {/* ── Chat panel — exact visual replica of the widget ── */}
          <div
            style={{
              borderRadius: 20,
              overflow: "hidden",
              boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
              border: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              flexDirection: "column",
              height: 560,
            }}
          >
            {/* Header */}
            <div
              style={{
                background: primaryColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.4)" }} />
                <span style={{ color: "#fff", fontSize: 14, fontWeight: 500 }}>
                  {agentName}
                </span>
              </div>
              {/* <button
                onClick={reset}
                aria-label="Start new conversation"
                className="nexus-icon-btn"
                style={{
                  padding: 6,
                  borderRadius: "50%",
                  border: "none",
                  background: "transparent",
                  color: "rgba(255,255,255,0.55)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button> */}
            </div>

            {/* Messages */}
            <div
              style={{
                flex: "1 1 0",
                overflowY: "auto",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                background: "#0d0d1a",
                minHeight: 0,
              }}
              className="scrollbar-beautiful"
            >
              {/* Welcome message */}
              {!historyLoading && messages.length == 0 && (
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <div
                    style={{
                      maxWidth: "82%",
                      padding: "10px 12px",
                      borderRadius: "16px 16px 16px 4px",
                      background: "rgba(255,255,255,0.06)",
                      fontSize: 14,
                      lineHeight: 1.55,
                      color: "rgba(255,255,255,0.82)",
                    }}
                  >
                    {welcomeMessage}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <MessageBubble key={msg.id} msg={msg} primaryColor={primaryColor} />
              ))}

              {isLoading && (
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <TypingIndicator color={primaryColor} />
                </div>
              )}

              {error && (
                <div
                  style={{
                    textAlign: "center",
                    fontSize: 12,
                    color: "rgba(248,113,113,0.75)",
                    padding: "4px 0",
                  }}
                >
                  {error}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div
              style={{
                background: "#0d0d1a",
                borderTop: "1px solid rgba(255,255,255,0.06)",
                padding: "10px 12px",
                display: "flex",
                alignItems: "flex-end",
                gap: 8,
                flexShrink: 0,
              }}
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={handleChange}
                onKeyDown={handleKey}
                placeholder="Type a message…"
                disabled={isLoading}
                className="nexus-input scrollbar-beautiful"
                style={{
                  flex: 1,
                  resize: "none",
                  overflowY: "auto",
                  maxHeight: 100,
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 14,
                  color: "rgba(255,255,255,0.82)",
                  lineHeight: 1.5,
                  fontFamily: "inherit",
                  transition: "border-color 0.15s",
                  opacity: isLoading ? 0.4 : 1,
                }}
              />
              <button
                onClick={submit}
                disabled={!draft.trim() || isLoading}
                aria-label="Send message"
                className="nexus-send-btn"
                style={{
                  flexShrink: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: "none",
                  background: draft.trim() && !isLoading
                    ? primaryColor
                    : "rgba(255,255,255,0.08)",
                  cursor: draft.trim() && !isLoading ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: !draft.trim() || isLoading ? 0.4 : 1,
                  transition: "all 0.15s",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="white" strokeWidth="2" strokeLinecap="round">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </div>
          </div>

          {/* Color swatch legend */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 12,
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                background: primaryColor,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>
              Primary colour · {primaryColor}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}


// ---------------------------------------------------------------------------
// Helper: metadata row
// ---------------------------------------------------------------------------

function MetaRow({
  label,
  value,
  mono,
  statusColor,
}: {
  label: string;
  value: string;
  mono?: boolean;
  statusColor?: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.3)",
          fontWeight: 500,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: 13,
          color: statusColor ?? "rgba(255,255,255,0.65)",
          fontFamily: mono ? "ui-monospace, monospace" : "inherit",
          wordBreak: "break-all",
        }}
      >
        {value}
      </span>
    </div>
  );
}
