import { useOutletContext } from "react-router-dom";
import type { Agent } from "../../../types";
import { NexusWidget } from "../../../../packages/widget/src/Widget";

type Ctx = { agent: Agent };

export function TestPanel() {
  const { agent } = useOutletContext<Ctx>();

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl border border-surface-border bg-surface-raised p-5 sm:p-6">
        <div className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300/75">
          <i className="ti ti-message-chatbot text-lg" aria-hidden="true" />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/60">
          Live preview
        </p>
        <h2 className="mt-2 text-base font-medium text-white">Try your agent</h2>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-white/40">
          Open the chat launcher in the bottom-right corner to test responses with the current knowledge, tools, and widget settings.
        </p>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/35">
          <span><i className="ti ti-corner-down-left mr-1 text-white/25" aria-hidden="true" />Enter to send</span>
          <span><i className="ti ti-refresh mr-1 text-white/25" aria-hidden="true" />Start a new session anytime</span>
        </div>
      </section>

      <NexusWidget
        position="bottom-right"
        theme="light"
        agentId={agent.id}
        agentName={agent.name}
        baseUrl={(import.meta.env.VITE_API_URL ?? "http://localhost:3001/api/v1").replace(/\/$/, "")}
        agentCoreUrl={(import.meta.env.VITE_AGENT_CORE_URL ?? "http://localhost:8000/api").replace(/\/$/, "")}
      />
    </>
  );
}
