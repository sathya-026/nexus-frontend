// useWidgetIdentity.ts
// Owns everything about *who* is talking to the agent: config, session id,
// auth token, and the expired flag. Nothing here knows about messages —
// that's useChat's job. The only place these two are deliberately wired
// together is Widget.tsx's handleResetSession.

import { useCallback, useEffect, useState } from "react";
import { storeToken, getOrCreateSessionId, readStoredToken, clearStoredToken, rotateSessionId } from "../session";
import type { AgentConfig } from "../types";


interface UseWidgetIdentityOptions {
  agentId: string;
  baseUrl?: string;
}

export function useWidgetIdentity({ agentId, baseUrl }: UseWidgetIdentityOptions) {
  const [agentConfig, setAgentConfig]   = useState<AgentConfig>();
  const [configLoaded, setConfigLoaded] = useState(false);
  const [sessionId, setSessionId]       = useState<string | null>(null);
  const [widgetToken, setWidgetToken]   = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const isPrivate = agentConfig?.accessType === "private";
  const showGate  = configLoaded && isPrivate && !widgetToken;
  const showChat  = configLoaded && (!isPrivate || !!widgetToken);

  // Silently issues a session token for public agents. Takes sid as a
  // param rather than reading state — needed right after a rotate, before
  // the state update has flushed to a re-render.
  const initSession = useCallback(async (sid: string) => {
    if (!baseUrl) return;
    try {
      const res = await fetch(`${baseUrl}/widget/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, sessionId: sid }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = (await res.json()) as { token: string; expiresAt: string };
      storeToken(agentId, data.token, data.expiresAt);
      setWidgetToken(data.token);
    } catch (err) {
      console.error(err);
    }
  }, [agentId, baseUrl]);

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
  }, [agentId, baseUrl, sessionId, initSession]);

  // EmailGate calls this on successful OTP verification.
  const handleAuthenticated = useCallback((token: string, expiresAt: string) => {
    storeToken(agentId, token, expiresAt);
    setWidgetToken(token);
  }, [agentId]);

  // useChat calls this on a 401. Only raises the flag — token/session stay
  // intact until the user picks an action in the overlay. That's what keeps
  // ChatPanel mounted (with its messages) under the blur.
  const handleSessionExpired = useCallback(() => {
    setSessionExpired(true);
  }, []);

  // "Reset session" — discard everything, start a brand-new conversation.
  // Public: re-authed silently right away. Private: clearing the token
  // alone is enough — showGate flips true once widgetToken is null.
  const prepareReset = useCallback(async () => {
    clearStoredToken(agentId);
    const freshSessionId = rotateSessionId(agentId);

    setWidgetToken(null);
    setSessionId(freshSessionId);
    setSessionExpired(false);

    if (!isPrivate) {
      await initSession(freshSessionId);
    }
  }, [agentId, isPrivate, initSession]);

  // "Continue this conversation" — private only. Same sessionId, so once
  // re-verified the conversation picks up exactly where it left off.
  const continueSession = useCallback(() => {
    clearStoredToken(agentId);
    setWidgetToken(null);
    setSessionExpired(false);
  }, [agentId]);

  return {
    agentConfig,
    configLoaded,
    sessionId,
    widgetToken,
    sessionExpired,
    isPrivate,
    showGate,
    showChat,
    handleAuthenticated,
    handleSessionExpired,
    prepareReset,
    continueSession,
  };
}