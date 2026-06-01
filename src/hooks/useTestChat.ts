// src/features/agents/tabs/useTestChat.ts
//
// Identical streaming logic to the published widget's useChat.ts,
// but scoped to the main app's test panel — no sessionStorage coupling,
// accepts agentId / apiKey / apiBaseUrl as plain arguments.

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { conversationApi } from "../api/conversation";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

const BASE_URL = import.meta.env.VITE_AGENT_CORE_URL ?? "http://localhost:8000/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface UseTestChatOptions {
  agentId: string;
  orgId: string;
}

type SseEvent =
  | { type: "start"; conversationId: string }
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };


// Per-agent session key so each agent keeps its own session across refreshes
function storageKey(agentId: string) {
  return `nexus_test_session_${agentId}`;
}

function getOrCreateSessionId(agentId: string): string {
  const existing = sessionStorage.getItem(storageKey(agentId));
  if (existing) return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem(storageKey(agentId), id);
  return id;
}

// ---------------------------------------------------------------------------
// SSE stream parser
// ---------------------------------------------------------------------------

/**
 * Buffers raw Uint8Array chunks from a fetch ReadableStream and yields
 * complete parsed SSE event objects, handling chunk boundaries correctly.
 */

async function* parseSseStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal: AbortSignal,
): AsyncGenerator<SseEvent> {
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      if (signal.aborted) return;

      const { done, value } = await reader.read();
      if (done) return;

      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        for (const line of part.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          try {
            yield JSON.parse(raw) as SseEvent;
          } catch {
            // Malformed JSON — skip
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
const messageKeys = {
  all: () => ["messages"] as const,
};

const useMessages = (data: { agentId: string; orgId: string; sessionId: string }) =>
  useQuery({
    queryKey: messageKeys.all(),
    queryFn: () => conversationApi.fetchHistory(data),
    retry: false,
    enabled: !!data.agentId,
  });

const useSessionKey = (data: { agentId: string; sessionId: string }) =>
  useQuery({
    queryKey: ["session-key", data.agentId] as const,
    queryFn: () => conversationApi.fetchSessionKey(data), // POST /widget/session
    enabled: !!data.agentId && !!data.sessionId,    
    staleTime: Infinity, // short-lived key managed server-side; don't auto-refetch    
  });

export function useTestChat({ agentId, orgId }: UseTestChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  // Ephemeral session — lives only in the hook instance (not sessionStorage)
  const sessionId = useRef<string>(getOrCreateSessionId(agentId));
  const {
    data: sessionKeyData,
    isLoading: _sessionLoading,
    isError: _isSessionError,    
  } = useSessionKey({ agentId, sessionId: sessionId.current });

  const { data: historyData, isFetching: historyLoading } = useMessages({
    agentId,
    orgId,
    sessionId: sessionId.current,
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (historyData?.messages) {
      setMessages(historyData.messages);
    }
    if (historyData?.conversationId) {
      setConversationId(historyData.conversationId);
    }
  }, [historyData]);

  // ── cancel ───────────────────────────────────────────────────────────────
  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
  }, []);

  // ── send ─────────────────────────────────────────────────────────────────
  const send = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);

    const userMsgId = `u_${Date.now()}`;
    const assistantMsgId = `a_${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: text.trim() },
    ]);
    setIsLoading(true);

    try {
      const res = await fetch(`${BASE_URL}/chat`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sessionKeyData?.token ?? ""}`,
        },
        body: JSON.stringify({
          agent_id: agentId,
          message: text.trim(),
          org_id: orgId,
          session_id: sessionId.current,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      setMessages((prev) => [
        ...prev,
        { id: assistantMsgId, role: "assistant", content: "" },
      ]);

      const reader = res.body.getReader();

      for await (const event of parseSseStream(reader, controller.signal)) {
        switch (event.type) {
          case "start":
            setConversationId(event.conversationId);
            break;

          case "token":
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: m.content + event.content }
                  : m,
              ),
            );
            break;

          case "done":
            break;

          case "error":
            setError(event.message);
            setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
            break;
        }
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setError("Something went wrong. Please try again.");
      setMessages((prev) =>
        prev.filter((m) => m.id !== userMsgId && m.id !== assistantMsgId),
      );
    } finally {
      setIsLoading(false);
    }
  }, [agentId, sessionKeyData, isLoading]);

  // ── reset ─────────────────────────────────────────────────────────────────
  // const reset = useCallback(() => {
  //   abortRef.current?.abort();
  //   setMessages([]);
  //   setConversationId(null);
  //   setError(null);
  //   setIsLoading(false);
  //   sessionId.current = `sess_${Math.random().toString(36).slice(2)}`;
  // }, []);

  return { messages, isLoading, historyLoading, error, conversationId, send, cancel };
}
