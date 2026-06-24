// packages/widget/src/useChat.ts
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, SseEvent, UseChatOptions } from "./types";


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
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchHistory = useCallback(async () => {
    setError(null);
    try {
      const historyRes = await fetch(`${BASE_URL}/chat/history`, {
        method: "POST",
        credentials: 'include',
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
        setError("Error Loading History");
      }
    }
  }, [agentId, sessionId, widgetToken]);

  useEffect(() => {
    if (widgetToken) {
      fetchHistory();
    }
  }, [widgetToken, fetchHistory]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
  }, []);


  const send = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading || !widgetToken) return;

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
          }),
        });

        if (res.status == 401 && onSessionExpired) {
          onSessionExpired();
        }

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
              setMessages((prev) =>
                prev.filter((m) => m.id !== assistantMsgId),
              );
              break;
          }
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;

        setError("Something went wrong. Please try again.");
        setMessages((prev) =>
          prev.filter(
            (m) => m.id !== userMsgId && m.id !== assistantMsgId,
          ),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [agentId, isLoading, sessionId, widgetToken, accessType],
  );

  return {
    messages,
    isLoading,
    error,
    conversationId,
    send,
    cancel,
  };
}