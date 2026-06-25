import { useOutletContext } from "react-router-dom";
import type { Agent } from "../../../types";

import { NexusWidget } from "../../../../packages/widget/src/Widget";
// import { NexusWidget } from "@nameless26/widget";

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type Ctx = { agent: Agent };

export function TestPanel() {
  const { agent } = useOutletContext<Ctx>();

  return (
    <>
      {/* ── Page layout: left info + right chat preview ─────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 400px",
          gap: 32,
          alignItems: "start",
          padding: "32px 0",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* ── Left column: session metadata ─────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Header */}
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 600,
                color: "var(--color-text-primary, #f1f1f5)",
              }}
            >
              Test Agent
            </h2>
            <p
              style={{
                margin: "6px 0 0",
                fontSize: 14,
                color: "var(--color-text-secondary, rgba(255,255,255,0.45))",
                maxWidth: 420,
                lineHeight: 1.6,
              }}
            >
              Send messages to your agent exactly as an end-user would.
            </p>
          </div>

          {/* Tips */}
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.06)",
              background: "rgba(255,255,255,0.02)",
              padding: "16px 20px",
            }}
          >
            <p
              style={{
                margin: "0 0 10px",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.25)",
              }}
            >
              Tips
            </p>
            {[
              "Press Enter to send, Shift+Enter for a new line.",
              "Each session keeps a unique ID — `New session` resets it.",
              "Streaming tokens appear in real-time, same as the live widget.",
              "Close this tab mid-stream to cancel the active request.",
            ].map((tip, i) => (
              <p
                key={i}
                style={{
                  margin: "0 0 6px",
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.35)",
                }}
              >
                {tip}
              </p>
            ))}
          </div>
        </div>

        <NexusWidget position="bottom-left" theme="light" agentId={agent.id} agentName={agent.name} baseUrl={(import.meta.env.VITE_API_URL ?? "http://localhost:3001/api/v1").replace(/\/$/, "")} agentCoreUrl={(import.meta.env.VITE_AGENT_CORE_URL ?? "http://localhost:8000/api").replace(/\/$/, "")} />
      </div>
    </>
  );
}