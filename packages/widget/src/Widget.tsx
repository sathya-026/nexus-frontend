import { useEffect, useRef, useState } from "react";
import { ChatPanel } from "./ChatPanel";
import { EmailGate } from "./EmailGate";
import { SessionExpiredOverlay } from "./SessionExpiredOverlay";
import {
  clearStoredToken,
  getOrCreateSessionId,
  readStoredToken,
  rotateSessionId,
  storeToken,
} from "./session";
import { resolveTokens, tokensToVars } from "./theme";
import { AgentConfig, NexusWidgetProps } from "./types";
import { useChat } from "./useChat";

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

  // ──────────────────────────────────────────────────────────────────────
  // IDENTITY & SESSION — owned entirely here so useChat is a dumb consumer.
  //
  //   sessionId      anonymous conversation pointer. EVERY chat request
  //                  needs one, public or private. Created once per agent.
  //   widgetToken    session credential. Public agents get one silently
  //                  via /widget/session; private agents get one from
  //                  EmailGate after OTP verification.
  //   sessionExpired set on a 401 from the agent core. Does NOT clear
  //                  token/session by itself — that only happens once the
  //                  user picks an action in SessionExpiredOverlay. This is
  //                  what keeps ChatPanel mounted (with its messages) under
  //                  the blur instead of yanking straight to EmailGate.
  // ──────────────────────────────────────────────────────────────────────

  const [agentConfig, setAgentConfig] = useState<AgentConfig>();
  const [configLoaded, setConfigLoaded] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [widgetToken, setWidgetToken] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const isPrivate = agentConfig?.accessType === "private";
  const showGate = configLoaded && isPrivate && !widgetToken;
  const showChat = configLoaded && (!isPrivate || !!widgetToken);

  // Silently issues a session token for public agents. Takes sessionId as
  // a param (not read from state) so it works correctly when called right
  // after a rotate, before the state update has flushed.
  const initSession = async (sid: string) => {
    try {
      const sessionRes = await fetch(`${baseUrl}/widget/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, sessionId: sid }),
      });

      if (!sessionRes.ok) throw new Error(`HTTP ${sessionRes.status}`);

      const sessionData = (await sessionRes.json()) as {
        token: string;
        expiresAt: string;
      };

      handleAuthenticated(sessionData.token, sessionData.expiresAt);
    } catch (err) {
      console.error(err);
    }
  };

  // Session id has no server dependency — resolve it immediately.
  useEffect(() => {
    setSessionId(getOrCreateSessionId(agentId));
  }, [agentId]);

  // Config tells us public vs private. Token restore only matters for
  // private, so it's nested here rather than a second effect racing this one.
  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;

    async function loadConfig(sid: string) {
      const resp = await fetch(`${baseUrl}/agents/${agentId}/widget-config`);
      const config = await resp.json();
      if (cancelled) return;

      setAgentConfig(config);
      const stored = readStoredToken(agentId);
      console.log(stored)

      if (stored) {
        setWidgetToken(stored.token);
        setConfigLoaded(true);
        if(stored.expired) {
          setSessionExpired(true);
        }
        return;
      }
      if (config.accessType === "public") {
        await initSession(sid);
      }
      setConfigLoaded(true);
    }

    loadConfig(sessionId);
    return () => { cancelled = true; };
  }, [agentId, baseUrl, sessionId]);

  // EmailGate calls this on successful OTP verification. Also used directly
  // by initSession for the public, no-auth-step path.
  function handleAuthenticated(token: string, expiresAt: string) {
    storeToken(agentId, token, expiresAt);
    setWidgetToken(token);
  }

  // useChat calls this when the agent core 401s. Just raises the flag —
  // see comment block above for why nothing is cleared yet.
  function handleSessionExpired() {
    setSessionExpired(true);
  }

  // ──────────────────────────────────────────────────────────────────────

  const [tokens, setTokens] = useState(() => resolveTokens(theme));

  const ref = useRef<HTMLDivElement>(null);
  const { messages, isLoading, error, send, cancel } = useChat({
    agentId,
    accessType: agentConfig?.accessType,
    baseUrl,
    agentCoreUrl,
    sessionId,
    widgetToken,
    onSessionExpired: handleSessionExpired,
  });

  // "Reset session" — discard everything, start a brand-new conversation.
  // Public: re-authed silently right away. Private: EmailGate handles it
  // (showGate flips true automatically once widgetToken is null).
  async function handleResetSession() {
    clearStoredToken(agentId);
    const freshSessionId = rotateSessionId(agentId);

    setWidgetToken(null);
    setSessionId(freshSessionId);
    // reset();
    setSessionExpired(false);

    if (!isPrivate) {
      await initSession(freshSessionId);
    }
  }

  // "Continue this conversation" — private only. Same sessionId, so once
  // re-verified the conversation picks up exactly where it left off.
  // Messages are left alone — this is the point of the option.
  function handleContinueSession() {
    clearStoredToken(agentId);
    setWidgetToken(null);
    setSessionExpired(false);
  }

  const isRight = position !== "bottom-left";

  const handleClose = () => {
    cancel();
    setIsOpen(false);
    setIsFullView(false);
  };

  useEffect(() => {
    setTokens(resolveTokens(theme));
    if (theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setTokens(resolveTokens("system"));
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  return (
    <>
      <style>{`
  .nexus-bubble-btn {
    transition: transform 0.2s ease, box-shadow 0.15s ease, opacity 0.18s ease;
  }
  .nexus-bubble-btn:hover {
    transform: scale(1.07) !important;
    box-shadow: 0 6px 28px rgba(0, 0, 0, 0.35) !important;
  }
  .nexus-bubble-btn:active { transform: scale(0.96) !important; }
  .nexus-input::-webkit-scrollbar {
    display: none;
  }
  .nexus-input {
    background: var(--nx-input-bg);
    border-color: var(--nx-input-border);
    color: var(--nx-text);
    width: 100%;
     scrollbar-width: none;
    -ms-overflow-style: none;
  }
  .nexus-input::placeholder { color: var(--nx-text-muted); }
  .nexus-input:focus { border-color: var(--nx-input-border-focus); outline: none; }

  .nexus-ctrl-btn {
    color: var(--nx-text-muted);
    transition: color 0.15s ease, background 0.15s ease;
    border-radius: 50%;
  }
  .nexus-ctrl-btn:hover {
    color: var(--nx-text);
    background: var(--nx-surface);
  }
`}</style>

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
            isFullView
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
                  width: 380,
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
            border: isFullView ? "none" : "1px solid var(--nx-border)",
            borderRadius: isFullView ? 0 : 16,
            boxShadow: isFullView ? "none" : "0 25px 50px -12px rgba(0,0,0,0.25)",
          }}>
            {showGate && baseUrl && (
              <EmailGate
                agentId={agentId}
                sessionId={sessionId}
                agentName={agentConfig!.name}
                primaryColor={agentConfig!.widgetConfig?.primaryColor ?? primaryColor}
                apiUrl={baseUrl}
                onClose={handleClose}
                onAuthenticated={handleAuthenticated}
              />
            )}

            {showChat && isOpen && (
              <SessionExpiredOverlay
                expired={sessionExpired}
                accessType={agentConfig?.accessType}
                primaryColor={primaryColor}
                onReset={handleResetSession}
                onContinue={isPrivate ? handleContinueSession : undefined}
              >
                <ChatPanel
                  agentName={agentName ?? 'Assistant'}
                  messages={messages}
                  isLoading={isLoading}
                  error={error ?? null}
                  primaryColor={primaryColor}
                  welcomeMessage={welcomeMessage}
                  onSend={send}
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
    </>
  );
}