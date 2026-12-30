import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { MarkdownMessage } from "./MarkdownMessage";
import type { ChatMessage, ChatPanelProps } from "./types";
import styles from "./chat.css?inline";
import { ThoughtProcess } from "./components/ThoughtProcess";

const ICONS = {
  newChat: "M12 5v14M5 12h14",
  expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  shrink: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
  close: "M18 6L6 18M6 6l12 12",
  send: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M5 12l7 7 7-7",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  check: "M20 6L9 17l-5-5",
  spark: "M12 3l2 6.5L20.5 12 14 14l-2 7-2-7-6.5-2L10 9.500z",
} as const;

const SUGGESTIONS: string[] = ["What can you help me with?", "What do you know about?"];

function Icon({ name, size = 18 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function IconButton({ name, label, onClick, className = "" }: {
  name: keyof typeof ICONS; label: string; onClick: () => void; className?: string;
}) {
  return (
    <button type="button" className={`nxc-icon ${className}`} aria-label={label} title={label} onClick={onClick}>
      <Icon name={name} />
    </button>
  );
}

function Message({ msg, active }: { msg: ChatMessage; active: boolean }) {
  const [copied, setCopied] = useState<boolean>(false);
  if (!msg.content && !msg.thinking && !msg.steps?.length) return null;
  if (msg.role === "user") return <div className="nxc-user">{msg.content}</div>;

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
          <IconButton name={copied ? "check" : "copy"} label="Copy reply" onClick={copy} className="nxc-copy" />
        </>
      )}
    </div>
  );
}

type Props = ChatPanelProps & { isFullView: boolean; onToggleFullView: () => void };

export function ChatPanel({
  agentName, messages, isLoading, error, primaryColor, welcomeMessage,
  onSend, onRetry, onStartNewChat, onClose, isFullView, onToggleFullView,
}: Props) {
  const [draft, setDraft] = useState<string>("");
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

  const submit = (): void => {
    if (!canSend) return;
    send(draft);
    setDraft("");
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    const isTouch: boolean = window.matchMedia("(pointer: coarse)").matches;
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
            {messages.map((msg) => <Message key={msg.id} msg={msg} active={isLoading && msg.id === last?.id} />)}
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
        <div className="nxc-composer">
          <textarea ref={inputRef} rows={1} value={draft} aria-label="Message"
            placeholder="Ask anything…" onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} />
          <button type="button" className="nxc-send" aria-label="Send message" disabled={!canSend} onClick={submit}>
            <Icon name="send" />
          </button>
        </div>
      </div>
    </div>
  );
}