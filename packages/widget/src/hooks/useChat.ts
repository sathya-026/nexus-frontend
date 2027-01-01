// packages/widget/src/useChat.ts
import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentStep, ChatError, ChatMessage, SseEvent, UseChatOptions } from "../types";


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
            // malformed SSE payload
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function useChat({ agentId, accessType, sessionId, widgetToken, baseUrl: BASE_URL, agentCoreUrl, onSessionExpired }: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const [canStop, setCanStop] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const lastTurnRef = useRef<{
    text: string;
    userMsgId: string;
    assistantMsgId: string;
    editLast: boolean;
  } | null>(null);
  // Messages the server has not confirmed saving, mapped to whether each is an edit.
  // Editing one of these must not replace the older message the server still has.
  const unsavedRef = useRef<Map<string, boolean>>(new Map());

  const fetchHistory = useCallback(async () => {
    setError(null);
    try {
      const historyRes = await fetch(`${BASE_URL}/chat/history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${widgetToken}`,
        },
        body: JSON.stringify({
          agentId,
          sessionId,
        }),
      });

      if (historyRes.status == 401 && onSessionExpired) {
        onSessionExpired();
      }

      if (historyRes.status == 404) {
        setMessages([]);
        setConversationId(null);
        return;
      }
      if (!historyRes.ok) {
        throw new Error(`HTTP ${historyRes.status}`);
      }

      const historyData = (await historyRes.json()) as {
        messages: ChatMessage[];
        conversationId?: string;
      };

      setMessages(historyData.messages ?? []);
      setConversationId(historyData.conversationId ?? null);
    } catch (err: any) {
      console.log(err)
      if (err.status != 404 && err?.name !== "AbortError") {
        setError({ message: "We couldn't load your chat history. You can still send a message." });
      }
    }
  }, [agentId, sessionId, widgetToken, BASE_URL, onSessionExpired]);

  useEffect(() => {
    if (widgetToken) {
      fetchHistory();
    }
  }, [widgetToken, fetchHistory]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
    setCanStop(false);
  }, []);

  /** Ask the server to stop. The open stream then finishes by itself. */
  const stop = useCallback(async (): Promise<void> => {
    if (!widgetToken) return;
    setCanStop(false);
    try {
      const res = await fetch(`${agentCoreUrl}/chat/stop`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${widgetToken}` },
        body: JSON.stringify({ agent_id: agentId, session_id: sessionId, access_type: accessType }),
      });
      if (res.status === 401 && onSessionExpired) onSessionExpired();
      if (!res.ok) setCanStop(true);
    } catch {
      setCanStop(true); // let the visitor try again
    }
  }, [agentCoreUrl, agentId, sessionId, accessType, widgetToken, onSessionExpired]);

  const sendMessage = useCallback(
    async (text: string, { isRetry = false, editId }: { isRetry?: boolean; editId?: string } = {}) => {
      if (!text.trim() || isLoading || !widgetToken) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setError(null);

      const turn = isRetry ? lastTurnRef.current : null;
      const userMsgId = turn?.userMsgId ?? `u_${Date.now()}`;
      const assistantMsgId = turn?.assistantMsgId ?? `a_${Date.now()}`;
      // A retry of a message that never arrived is sent the way the first attempt was
      const editLast: boolean = turn
        ? !!unsavedRef.current.has(turn.userMsgId) && turn.editLast
        : editId !== undefined && (unsavedRef.current.get(editId) ?? true);
      if (!isRetry) {
        lastTurnRef.current = {
          text: text.trim(),
          userMsgId,
          assistantMsgId,
          editLast,
        };
        unsavedRef.current.set(userMsgId, editLast);
      } else {
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantMsgId
              ? { ...message, content: "" }
              : message,
          ),
        );
      }

      if (!isRetry) {
        setMessages((prev) => {
          // An edit replaces the old message and everything after it
          const at = editId === undefined ? -1 : prev.findIndex((m) => m.id === editId);
          return [
            ...(at === -1 ? prev : prev.slice(0, at)),
            { id: userMsgId, role: "user", content: text.trim() },
          ];
        });
      }
      setIsLoading(true);
      try {
        const res = await fetch(`${agentCoreUrl}/chat`, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${widgetToken}`,
          },
          body: JSON.stringify({
            agent_id: agentId,
            message: text.trim(),
            session_id: sessionId,
            access_type: accessType,
            edit_last: editLast,
          }),
        });

        if (res.status == 401 && onSessionExpired) {
          onSessionExpired();
        }

        if (!res.ok || !res.body) {
          throw new Error("We couldn't send your message. Please try again.");
        }

        setMessages((prev) => [
          ...prev.filter((message) => message.id !== assistantMsgId),
          { id: assistantMsgId, role: "assistant", content: "" },
        ]);

        const reader = res.body.getReader();

        for await (const event of parseSseStream(reader, controller.signal)) {
          // Anything past "start" means the message is saved, unless it was turned away
          if (event.type !== "start" && !(event.type === "error" && (event.code as string) === "TURN_IN_PROGRESS")) {
            unsavedRef.current.delete(userMsgId);
          }
          switch (event.type) {
            case "start":
              setConversationId(event.conversationId);
              setCanStop(true); // the turn exists now, so it can be stopped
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
            case "thinking":
              setMessages((prev) => prev.map((m) =>
                m.id === assistantMsgId ? { ...m, thinking: (m.thinking ?? "") + event.content } : m));
              break;
            case "step": {
              const step: AgentStep = { id: event.id, name: event.name, state: event.state };
              setMessages((prev) => prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, steps: [...(m.steps ?? []).filter((s) => s.id !== step.id), step] }
                  : m));
              break;
            }
            case "done":
              break;
            case "error":
              setError({
                message: event.message,
                code: event.code,
                retryable: event.retryable,
                requestId: event.requestId,
              });
              return;
          }
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;

        setError({
          message: "We couldn't send your message. Please check your connection and try again.",
        });
      } finally {
        setIsLoading(false);
        setCanStop(false);
      }
    },
    [agentCoreUrl, agentId, isLoading, sessionId, widgetToken, accessType, onSessionExpired],
  );

  const send = useCallback((text: string) => sendMessage(text), [sendMessage]);

  const retry = useCallback(() => {
    const lastTurn = lastTurnRef.current;
    if (lastTurn) void sendMessage(lastTurn.text, { isRetry: true });
  }, [sendMessage]);

  const editLast = useCallback(
    (messageId: string, text: string) => sendMessage(text, { editId: messageId }),
    [sendMessage],
  );

  const startNewChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    setError(null);
    lastTurnRef.current = null;
    unsavedRef.current.clear();
  }, []);

  return {
    messages,
    isLoading,
    error,
    conversationId,
    send,
    retry,
    startNewChat,
    cancel,
    stop,
    canStop,
    editLast,
  };
}