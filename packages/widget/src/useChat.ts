// packages/widget/src/useChat.ts
/**
 * Chat state and streaming logic for the Nexus widget.
 *
 * Communication pattern:
 *   1. POST /chat  →  opens an SSE stream
 *   2. Read stream →  parse events, update assistant message in place
 *   3. Stream ends →  set isLoading false
 *
 * SSE event shapes (all JSON):
 *   { type: "start", conversationId: string }  — first event, from NestJS
 *   { type: "token", content: string }          — one per streamed token
 *   { type: "done" }                            — stream complete
 *   { type: "error", message: string }          — planner or network failure
 *
 * Chunk boundary handling:
 *   reader.read() does not align with SSE event boundaries.
 *   A single read may return half an event or several events.
 *   parseSseStream() buffers raw text and splits on "\n\n" (the SSE
 *   event separator) so every yielded object is a complete parsed event.
 *
 * Abort:
 *   An AbortController is kept in a ref. Any new send() cancels a
 *   previous in-flight stream before starting the next one. The widget's
 *   onClose handler can also call cancel() to stop generation when the
 *   panel closes.
 */

import { useState, useCallback, useRef } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id:      string;
  role:    "user" | "assistant";
  content: string;
}

interface UseChatOptions {
  agentId:    string;
  apiKey:     string;
  apiBaseUrl: string;
  endUserId?: string;
}

type SseEvent =
  | { type: "start";  conversationId: string }
  | { type: "token";  content: string         }
  | { type: "done"                            }
  | { type: "error";  message: string         };


// ---------------------------------------------------------------------------
// SSE stream parser
// ---------------------------------------------------------------------------

/**
 * Reads a Uint8Array stream and yields parsed SSE event objects.
 *
 * The SSE wire format is:
 *   data: <json>\n\n
 *
 * Each call to reader.read() may return an arbitrary slice of this byte
 * sequence. We accumulate into `buffer`, split on "\n\n" to extract
 * complete events, and keep any trailing incomplete bytes for the next read.
 */
async function* parseSseStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal: AbortSignal,
): AsyncGenerator<SseEvent> {
  const decoder = new TextDecoder();
  let buffer    = "";

  try {
    while (true) {
      if (signal.aborted) return;

      const { done, value } = await reader.read();
      if (done) return;

      // stream: true tells the decoder this is a partial decode —
      // keeps multi-byte UTF-8 sequences intact across chunk boundaries
      buffer += decoder.decode(value, { stream: true });

      // Split on the SSE event separator
      const parts = buffer.split("\n\n");

      // The last element may be an incomplete event — keep it in the buffer
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        for (const line of part.split("\n")) {
          if (!line.startsWith("data: ")) continue;

          const raw = line.slice(6).trim();
          try {
            yield JSON.parse(raw) as SseEvent;
          } catch {
            // Malformed JSON in an SSE event — skip and continue
          }
        }
      }
    }
  } finally {
    // Release the reader lock whether we finished, errored, or were aborted
    reader.releaseLock();
  }
}


// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useChat({
  agentId,
  apiKey,
  apiBaseUrl,
  endUserId,
}: UseChatOptions) {
  const [messages,       setMessages]       = useState<ChatMessage[]>([]);
  const [isLoading,      setIsLoading]      = useState(false);
  const [error,          setError]          = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  // Stable session ID — lives in sessionStorage so it resets when the tab closes
  const sessionId = useRef<string>(
    sessionStorage.getItem("nexus_session") ?? (() => {
      const id = `sess_${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("nexus_session", id);
      return id;
    })()
  );

  // AbortController for the current in-flight stream
  const abortRef = useRef<AbortController | null>(null);

  // ── cancel ───────────────────────────────────────────────────────────────
  // Exposed so the widget's close button can stop generation immediately
  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
  }, []);

  // ── send ─────────────────────────────────────────────────────────────────
  const send = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    // Cancel any previous in-flight stream before starting a new one
    abortRef.current?.abort();
    const controller      = new AbortController();
    abortRef.current      = controller;

    setError(null);

    // Stable IDs for the two messages we're about to add
    const userMsgId      = `u_${Date.now()}`;
    const assistantMsgId = `a_${Date.now()}`;

    // Optimistically add the user's message
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: text.trim() },
    ]);
    setIsLoading(true);

    try {
      const res = await fetch(`${apiBaseUrl}/chat`, {
        method:  "POST",
        signal:  controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-Api-Key":    apiKey,
        },
        body: JSON.stringify({
          agentId,
          sessionId:  sessionId.current,
          message:    text.trim(),
          endUserId,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      // Add the assistant message placeholder now that we have a live stream.
      // We insert it empty and patch it in place as tokens arrive — the user
      // sees the cursor appear immediately rather than waiting for the first token.
      setMessages((prev) => [
        ...prev,
        { id: assistantMsgId, role: "assistant", content: "" },
      ]);

      // Consume the SSE stream
      const reader = res.body.getReader();

      for await (const event of parseSseStream(reader, controller.signal)) {

        switch (event.type) {

          case "start":
            setConversationId(event.conversationId);
            break;

          case "token":
            // Append token to the assistant message already in the list
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: m.content + event.content }
                  : m,
              ),
            );
            break;

          case "done":
            // Stream finished cleanly — nothing extra to do,
            // the message has been assembled token by token above
            break;

          case "error":
            setError(event.message);
            // Remove the partial assistant message so the UI doesn't show
            // a broken half-response
            setMessages((prev) =>
              prev.filter((m) => m.id !== assistantMsgId),
            );
            break;
        }
      }

    } catch (err: any) {
      // AbortError is expected when cancel() is called — not a user-visible error
      if (err?.name === "AbortError") return;

      setError("Something went wrong. Please try again.");

      // Roll back both the user message and the assistant placeholder
      setMessages((prev) =>
        prev.filter(
          (m) => m.id !== userMsgId && m.id !== assistantMsgId,
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [agentId, apiKey, apiBaseUrl, endUserId, isLoading]);

  // ── reset ─────────────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setConversationId(null);
    setError(null);
    setIsLoading(false);
    sessionStorage.removeItem("nexus_session");
    sessionId.current = `sess_${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem("nexus_session", sessionId.current);
  }, []);

  return { messages, isLoading, error, conversationId, send, reset, cancel };
}