import { useState } from "react";
import { MarkdownMessage } from "../MarkdownMessage";
import type { AgentStep, ChatMessage } from "../types";

const LABELS: Record<string, string> = {
  search_knowledge_base: "Searching the knowledge base",
  list_capabilities: "Checking what I can do",
};

const label = (name: string): string => LABELS[name] ?? `Using ${name.replace(/_/g, " ")}`;

export function ThoughtProcess({ msg, active }: { msg: ChatMessage; active: boolean }) {
  const [defaultOpen] = useState(active);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open: boolean = choice ?? (defaultOpen || active);
  const thinking: boolean = active && !msg.content;
  const bodyId = `nxc-thought-${msg.id}`;

  return (
    <div className={`nxc-thought${active ? " nxc-thought-active" : ""}`}>
      <button
        className="nxc-thought-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        aria-label={`${thinking ? "Thinking" : "Thought process"}, ${open ? "collapse" : "expand"}`}
        onClick={() => setChoice(!open)}
      >
        {/* {active && <span className="nxc-thought-spinner" aria-hidden="true" />} */}
        <span>{thinking ? "Thinking" : "Thought process"}</span>
        {active && <span className="nxc-thought-dots" aria-hidden="true"><i /><i /><i /></span>}
        <span className={`nxc-thought-chevron${open ? " nxc-thought-chevron-open" : ""}`} aria-hidden="true">
          ›
        </span>
      </button>
      <div id={bodyId} className="nxc-thought-body" hidden={!open}>
        {!!msg.steps?.length && (
          <div className="nxc-thought-steps" aria-live="polite">
            {msg.steps.map((step: AgentStep) => {
              const state = step.state === "failed"
                ? "failed"
                : step.state === "done" || !active
                  ? "done"
                  : "running";

              return (
                <div key={step.id} className={`nxc-thought-step nxc-thought-step-${state}`}>
                  <span className="nxc-thought-step-icon" aria-hidden="true">
                    {state === "running" ? <span className="nxc-thought-spinner" /> : state === "failed" ? "×" : "✓"}
                  </span>
                  <span className="nxc-thought-step-label">{label(step.name)}</span>
                  {/* {state === "running" && <span className="nxc-thought-step-status">In progress</span>}
                  {state === "failed" && <span className="nxc-thought-step-status">Couldn’t complete</span>} */}
                </div>
              );
            })}
          </div>
        )}
        {msg.thinking && (
          <div className="nxc-thought-text">
            <MarkdownMessage content={msg.thinking} />
          </div>
        )}
        {active && !msg.steps?.length && !msg.thinking && (
          <div className="nxc-thought-wait" role="status">
            <span className="nxc-thought-dots" aria-hidden="true"><i /><i /><i /></span>
            <span>{msg.content ? "Writing response" : "Working through your request"}</span>
          </div>
        )}
      </div>
    </div>
  );
}