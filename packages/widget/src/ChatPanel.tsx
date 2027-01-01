import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { MarkdownMessage } from "./MarkdownMessage";
import type { ChatMessage, ChatPanelProps } from "./types";
import styles from "./chat.css?inline";
import { ThoughtProcess } from "./components/ThoughtProcess";

// 24px grid, round strokes (shapes follow the Lucide icon set)
const ICONS = {
  newChat: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.4 2.6a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z",
  expand: "M15 3h6v6M21 3l-7 7M3 21l7-7M9 21H3v-6",
  shrink: "M4 14h6v6M10 14l-7 7M20 10h-6V4M14 10l7-7",
  close: "M18 6 6 18M6 6l12 12",
  send: "m5 12 7-7 7 7M12 19V5",
  down: "M12 5v14m7-7-7 7-7-7",
  copy: "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2",
  check: "M20 6 9 17l-5-5",
  edit: "M21.17 6.81a2.82 2.82 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.36-1.32a2 2 0 0 0 .83-.5zM15 5l4 4",
  stop: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
  spark: "M11 3 9.1 8.8a2 2 0 0 1-1.3 1.3L2 12l5.8 1.9a2 2 0 0 1 1.3 1.3L11 21l1.9-5.8a2 2 0 0 1 1.3-1.3L20 12l-5.8-1.9a2 2 0 0 1-1.3-1.3zM20 2v4M22 4h-4",
} as const;

const SUGGESTIONS: string[] = ["What can you help me with?", "What do you know about?"];

function Icon({ name, size = 18 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={name === "stop" ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function IconButton({ name, label, onClick, className = "", size }: {
  name: keyof typeof ICONS; label: string; onClick: () => void; className?: string; size?: number;
}) {
  return (
    <button type="button" className={`nxc-icon ${className}`} aria-label={label} title={label} onClick={onClick}>
      <Icon name={name} size={size} />
    </button>
  );
}

function Message({ msg, active, editing, onEdit }: {
  msg: ChatMessage; active: boolean; editing: boolean; onEdit?: () => void;
}) {
  const [copied, setCopied] = useState<boolean>(false);
  if (!msg.content && !msg.thinking && !msg.steps?.length) return null;
  if (msg.role === "user") {
    return (
      <div className={`nxc-user-row${editing ? " nxc-editing-row" : ""}`}>
        <div className="nxc-user">{msg.content}</div>
        {onEdit && <IconButton name="edit" label="Edit message" onClick={onEdit} className="nxc-edit" size={15} />}
      </div>
    );
  }

  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="nxc-assistant">
      {(active || msg.thinking || msg.steps?.length) && <ThoughtProcess msg={msg} active={active} />}
      {msg.content && (
        <>
          <div className="nxc-card"><MarkdownMessage content={msg.content} /></div>
          <IconButton name={copied ? "check" : "copy"} label="Copy reply" onClick={copy} className="nxc-copy" size={15} />
        </>
      )}
    </div>
  );
}

type Props = ChatPanelProps & { isFullView: boolean; onToggleFullView: () => void };

export function ChatPanel({
  agentName, messages, isLoading, error, primaryColor, welcomeMessage,
  onSend, onRetry, onStop, canStop, onEdit, onStartNewChat, onClose, isFullView, onToggleFullView,
}: Props) {
  const [draft, setDraft] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState<boolean>(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef<boolean>(true);

  const isEmpty: boolean = messages.length === 0;
  const canSend: boolean = !!draft.trim() && !isLoading;
  const last: ChatMessage | undefined = messages[messages.length - 1];
  const hasActivity: boolean =
    last?.role === "assistant" && !!(last.content || last.thinking || last.steps?.length);
  const isThinking: boolean = isLoading && !hasActivity;
  const lastUserId: string | undefined = [...messages].reverse().find((m) => m.role === "user")?.id;
  // Ignored once that message is no longer the last one, e.g. after "New chat"
  const isEditing: boolean = editingId !== null && editingId === lastUserId;
  const initial: string = agentName.charAt(0).toUpperCase();

  const scrollToBottom = (behavior: ScrollBehavior): void => {
    const el = scrollRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior });
  };

  useEffect(() => {
    if (stickRef.current) scrollToBottom("auto");
  }, [messages, isLoading, error]);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft]);

  const handleScroll = (): void => {
    const el = scrollRef.current;
    if (!el) return;
    const near: boolean = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stickRef.current = near;
    setAtBottom(near);
  };

  const send = (text: string): void => {
    if (!text.trim() || isLoading) return;
    stickRef.current = true;
    onSend(text.trim());
  };

  const startEdit = (msg: ChatMessage): void => {
    setEditingId(msg.id);
    setDraft(msg.content);
    inputRef.current?.focus({ preventScroll: true });
    // The message may be above a long reply, so bring it into view
    stickRef.current = false;
    const rows = scrollRef.current?.querySelectorAll(".nxc-user-row");
    rows?.[rows.length - 1]?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const cancelEdit = (): void => {
    setEditingId(null);
    setDraft("");
  };

  const submit = (): void => {
    if (!canSend) return;
    if (isEditing && editingId) {
      stickRef.current = true;
      onEdit(editingId, draft.trim());
    } else {
      send(draft);
    }
    cancelEdit();
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    const isTouch: boolean = window.matchMedia("(pointer: coarse)").matches;
    if (e.key === "Escape" && isEditing) {
      cancelEdit();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isTouch) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="nxc" role="dialog" aria-label={`${agentName} chat`}
      style={{ "--nxc-primary": primaryColor } as CSSProperties}>
      <style>{styles}</style>
      <header className="nxc-header">
        <div className="nxc-avatar">{initial}</div>
        <div className="nxc-heading">
          <strong>{agentName}</strong>
          <span>{isLoading ? "Thinking…" : "AI assistant"}</span>
        </div>
        {!isEmpty && <IconButton name="newChat" label="New chat" onClick={onStartNewChat} />}
        <IconButton name={isFullView ? "shrink" : "expand"} label={isFullView ? "Exit full view" : "Full view"}
          onClick={onToggleFullView} className="nxc-desktop" />
        <IconButton name="close" label="Close chat" onClick={onClose} />
      </header>

      {isEmpty ? (
        <div className="nxc-welcome">
          <div className="nxc-hero"><Icon name="spark" size={30} /></div>
          <h2>Hi, I'm {agentName}</h2>
          <p>{welcomeMessage}</p>
          <div className="nxc-chips">
            {SUGGESTIONS.map((text) => (
              <button type="button" key={text} onClick={() => send(text)}>{text}</button>
            ))}
          </div>
        </div>
      ) : (
        <div className="nxc-scroll" ref={scrollRef} onScroll={handleScroll}>
          <div className="nxc-column nxc-messages" aria-live="polite">
            {messages.map((msg) => (
              <Message key={msg.id} msg={msg} active={isLoading && msg.id === last?.id}
                editing={isEditing && msg.id === editingId}
                onEdit={!isLoading && msg.id === lastUserId ? () => startEdit(msg) : undefined} />
            ))}
            {isThinking && (
              <div className="nxc-card nxc-typing" aria-label={`${agentName} is typing`}>
                <span /><span /><span />
              </div>
            )}
            {error && (
              <div className="nxc-error" role="alert">
                <p>{error.message}</p>
                {error.requestId && <small>Ref: {error.requestId}</small>}
                {error.retryable === true && <button type="button" onClick={onRetry}>Try again</button>}
                {error.code === "too_long" && <button type="button" onClick={onStartNewChat}>Start a new chat</button>}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="nxc-footer nxc-column">
        {!isEmpty && !atBottom && (
          <IconButton name="down" label="Scroll to bottom" className="nxc-jump" onClick={() => scrollToBottom("smooth")} />
        )}
        {isEditing && (
          <div className="nxc-editing">
            <span>Editing your last message</span>
            <button type="button" onClick={cancelEdit}>Cancel</button>
          </div>
        )}
        <div className="nxc-composer">
          <textarea ref={inputRef} rows={1} value={draft} aria-label="Message"
            placeholder="Ask anything…" onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} />
          {isLoading ? (
            <button type="button" className="nxc-send" aria-label="Stop reply" title="Stop" disabled={!canStop} onClick={onStop}>
              <Icon name="stop" />
            </button>
          ) : (
            <button type="button" className="nxc-send" aria-label="Send message" disabled={!canSend} onClick={submit}>
              <Icon name="send" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}