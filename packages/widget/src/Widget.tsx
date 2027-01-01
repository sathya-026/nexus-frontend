import { useEffect, useRef, useState } from "react";
import { ChatPanel } from "./ChatPanel";
import { EmailGate } from "./EmailGate";
import { SessionExpiredOverlay } from "./SessionExpiredOverlay";
import { tokensToVars } from "./theme";
import type { NexusWidgetProps } from "./types";
import { useChat } from "./hooks/useChat";
import { useWidgetIdentity } from "./hooks/useWidgetIdentity";
import { useWidgetTheme } from "./hooks/useWidgetTheme";

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches,
  );
  useEffect(() => {
    const query: MediaQueryList = window.matchMedia("(max-width: 640px)");
    const update = (): void => setIsMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isMobile;
}

export function NexusWidget({
  agentId,
  agentName,
  baseUrl,
  agentCoreUrl,
  primaryColor = "#6366f1",
  welcomeMessage = "How can I help you?",
  position = "bottom-right",
  theme = "light",
}: NexusWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullView, setIsFullView] = useState(false);

  // Identity & session — full story lives in useWidgetIdentity.
  const identity = useWidgetIdentity({ agentId, baseUrl });

  // Theme tokens.
  const { tokens } = useWidgetTheme(theme);

  // Conversation.
  const { messages, isLoading, error, send, retry, startNewChat, cancel, stop, canStop, editLast } = useChat({
    agentId,
    accessType: identity.agentConfig?.accessType,
    baseUrl,
    agentCoreUrl,
    sessionId: identity.sessionId,
    widgetToken: identity.widgetToken,
    onSessionExpired: identity.handleSessionExpired,
  });

  const ref = useRef<HTMLDivElement>(null);
  const isRight = position !== "bottom-left";
  const isMobile: boolean = useIsMobile();
  const isFullScreen: boolean = isFullView || (isOpen && isMobile);

  const handleClose = () => {
    cancel();
    setIsOpen(false);
    setIsFullView(false);
  };

  // Reset touches BOTH identity (token/session) and conversation
  // (messages) — that's the one piece of cross-hook coordination, and it
  // stays visible here rather than hidden inside either hook.
  async function handleResetSession() {
    await identity.prepareReset();
  }

  async function handleStartNewChat() {
    startNewChat();
    await identity.prepareReset();
  }

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
        fontFamily: "system-ui, -apple-system, sans-serif",
        ...tokensToVars(tokens),
      }}
    >
      {/* ── Chat Panel ── */}
      <div
        style={
          isFullScreen
            ? {
              position: "absolute",
              inset: 0,
              opacity: 1,
              pointerEvents: "auto",
              transition: "all 0.25s ease",
            }
            : isOpen
              ? {
                position: "absolute",
                top: 10,
                bottom: 10,
                width: 400,
                opacity: 1,
                [isRight ? "right" : "left"]: 10,
                pointerEvents: "auto",
                transition: "all 0.28s cubic-bezier(0.34, 1.45, 0.64, 1)",
              }
              : {
                position: "absolute",
                [isRight ? "right" : "left"]: 20,
                bottom: 88,
                width: 420,
                height: "calc(100vh - 108px)",
                border: '1px solid var(--nx-border)',
                opacity: 0,
                transform: "scale(0.82) translateY(12px)",
                transformOrigin: `bottom ${isRight ? "right" : "left"}`,
                pointerEvents: "none",
                transition: "all 0.2s ease-in",
              }
        }
      >
        <div style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflow: "hidden",
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "var(--nx-bg)",
          border: isFullScreen ? "none" : "1px solid var(--nx-border)",
          borderRadius: isFullScreen ? 0 : 20,
          boxShadow: isFullScreen ? "none" : "0 25px 50px -12px rgba(0,0,0,0.25)",
        }}>
          {identity.showGate && baseUrl && (
            <EmailGate
              agentId={agentId}
              sessionId={identity.sessionId}
              agentName={identity.agentConfig!.name}
              primaryColor={identity.agentConfig!.widgetConfig?.primaryColor ?? '#2563EB'}
              apiUrl={baseUrl}
              onClose={handleClose}
              onAuthenticated={identity.handleAuthenticated}
            />
          )}

          {identity.showChat && isOpen && (
            <SessionExpiredOverlay
              expired={identity.sessionExpired}
              accessType={identity.agentConfig?.accessType}
              primaryColor={primaryColor}
              onReset={handleResetSession}
              onContinue={identity.isPrivate ? identity.continueSession : undefined}
            >
              <ChatPanel
                agentName={agentName ?? 'Assistant'}
                messages={messages}
                isLoading={isLoading}
                error={error ?? null}
                primaryColor={primaryColor}
                welcomeMessage={welcomeMessage}
                onSend={send}
                onStop={stop}
                canStop={canStop}
                onEdit={editLast}
                onRetry={retry}
                onStartNewChat={handleStartNewChat}
                onClose={handleClose}
                onToggleFullView={() => setIsFullView((prev) => !prev)}
                isFullView={isFullView}
              />
            </SessionExpiredOverlay>
          )}
        </div>
      </div>

      {/* ── Launcher Bubble ── */}
      <button
        className="nexus-bubble-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close chat" : "Open chat"}
        aria-expanded={isOpen}
        style={{
          position: "absolute",
          [isRight ? "right" : "left"]: 20,
          bottom: 20,
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: primaryColor,
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.28)",
          pointerEvents: isOpen ? "none" : "auto",
          opacity: isOpen ? 0 : 1,
          transform: isOpen ? "scale(0.5)" : "scale(1)",
        }}
      >
        <span style={{ position: "relative", width: 40, height: 40 }}>
          <span
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "opacity 0.2s ease, transform 0.2s ease",
              opacity: isOpen ? 0 : 1,
              transform: isOpen ? "scale(0.65) rotate(-15deg)" : "scale(1) rotate(0deg)",
            }}
          >
            <svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
              <circle cx="256" cy="256" r="220" fill="#6366f1" />
              <rect x="156" y="150" width="200" height="170" rx="36" fill="white" />
              <line x1="256" y1="120" x2="256" y2="150"
                stroke="white" strokeWidth="10" strokeLinecap="round" />
              <circle cx="256" cy="105" r="14" fill="white" />
              <circle cx="210" cy="220" r="18" fill="#6366f1" />
              <circle cx="302" cy="220" r="18" fill="#6366f1" />
              <rect x="206" y="265" width="100" height="16" rx="8" fill="#6366f1" />
              <rect x="132" y="205" width="24" height="60" rx="12" fill="white" />
              <rect x="356" y="205" width="24" height="60" rx="12" fill="white" />
              <path d="M180 340
           h152
           a24 24 0 0 1 24 24
           v20
           a24 24 0 0 1 -24 24
           h-80
           l-28 24
           8-24
           h-52
           a24 24 0 0 1 -24 -24
           v-20
           a24 24 0 0 1 24 -24z"
                fill="white" />
              <circle cx="220" cy="374" r="8" fill="#6366f1" />
              <circle cx="256" cy="374" r="8" fill="#6366f1" />
              <circle cx="292" cy="374" r="8" fill="#6366f1" />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
}