// packages/widget/src/Widget.tsx
/**
 * Root widget component.
 * Renders the floating bubble + the chat panel.
 * Position and colour driven by props from the embed snippet.
 */
import { useState } from "react";
import { ChatPanel } from "./ChatPanel";
import { useChat }   from "./useChat";

export interface NexusWidgetProps {
  agentId:        string;
  apiKey:         string;
  apiBaseUrl?:    string;
  agentName?:     string;
  welcomeMessage?: string;
  primaryColor?:  string;
  position?:      "bottom-right" | "bottom-left";
  endUserId?:     string;
}

const PANEL_W = 360;
const PANEL_H = 520;

export function NexusWidget({
  agentId,
  apiKey,
  apiBaseUrl    = "http://localhost:8000/api/v1",
  agentName     = "Assistant",
  welcomeMessage = "Hi! How can I help you today?",
  primaryColor  = "#f59e0b",
  position      = "bottom-right",
  endUserId,
}: NexusWidgetProps) {
  const [open, setOpen] = useState(false);

  const { messages, isLoading, error, send, reset, cancel } = useChat({
    agentId, apiKey, apiBaseUrl, endUserId,
  });

  const handleClose = () => {
    cancel();
    setOpen(false);
  };

  const isRight = position === "bottom-right";
  const side    = isRight
    ? { right: 24, bottom: 88 }
    : { left:  24, bottom: 88 };
  const bubble  = isRight
    ? { right: 24, bottom: 24 }
    : { left:  24, bottom: 24 };

  return (
    <>
      {/* ── Chat panel ──────────────────────────────────────────── */}
      {open && (
        <div
          style={{
            position: "fixed",
            ...side,
            width:  PANEL_W,
            height: PANEL_H,
            zIndex: 2147483646,
            animation: "nexusFadeUp 0.18s ease-out",
          }}
        >
          <style>{`
            @keyframes nexusFadeUp {
              from { opacity: 0; transform: translateY(10px); }
              to   { opacity: 1; transform: translateY(0);    }
            }
          `}</style>
          <ChatPanel
            messages={messages}
            isLoading={isLoading}
            error={error}
            welcomeMessage={welcomeMessage}
            primaryColor={primaryColor}
            agentName={agentName}
            onSend={send}
            onClose={handleClose}
            onReset={reset}
          />
        </div>
      )}

      {/* ── Floating bubble ─────────────────────────────────────── */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        style={{
          position:         "fixed",
          ...bubble,
          width:            52,
          height:           52,
          borderRadius:     "50%",
          background:       primaryColor,
          border:           "none",
          cursor:           "pointer",
          zIndex:           2147483647,
          display:          "flex",
          alignItems:       "center",
          justifyContent:   "center",
          boxShadow:        "0 4px 20px rgba(0,0,0,0.35)",
          transition:       "transform 0.15s ease, box-shadow 0.15s ease",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.08)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
        }}
      >
        {/* Toggle icon — chat bubble ↔ close X */}
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
               stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
               stroke="white" strokeWidth="2" strokeLinecap="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        )}

        {/* Unread dot — shown when closed and there are messages */}
        {!open && messages.length > 0 && (
          <span style={{
            position: "absolute", top: 4, right: 4,
            width: 10, height: 10, borderRadius: "50%",
            background: "#ef4444",
            border: "2px solid white",
          }} />
        )}
      </button>
    </>
  );
}