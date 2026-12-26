import { useOutletContext } from "react-router-dom";
import type { Agent } from "../../types";
import { useRole } from "../../hooks/useRole";
import { EmbedCode } from "./tabs/EmbedCode";
import { KnowledgeBase } from "./tabs/KnowledgeBase";
import { TestPanel } from "./tabs/TestPanel";
import { ToolBuilder } from "./tabs/ToolBuilder";

type Ctx = { agent: Agent };

export function AgentWorkspace() {
  const { agent } = useOutletContext<Ctx>();
  const { canManageAgents } = useRole();

  return (
    <main className="mx-auto max-w-[1600px] space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-amber-400/[0.08] via-surface-raised to-violet-500/[0.05] p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300/70">
                Agent workspace
              </p>
              <h2 className="mt-2 text-xl font-medium text-white sm:text-2xl">
                Configure, test, and launch {agent.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/45">
                Manage the knowledge and tools your agent uses, preview its responses, and copy the embed code—all from one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-white/55">
                <i className="ti ti-brain mr-1.5 text-amber-300/70" aria-hidden="true" />
                {(agent.llmProvider || "openai").toUpperCase()} · {agent.llmModel || "Model"}
              </span>
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-white/55">
                <i className="ti ti-lock mr-1.5 text-violet-300/70" aria-hidden="true" />
                {agent.accessType === "public" ? "Public access" : "Private access"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-surface-border bg-surface-raised p-5 sm:p-6">
          <KnowledgeBase />
        </section>
        <section className="min-w-0 rounded-2xl border border-surface-border bg-surface-raised p-5 sm:p-6">
          <ToolBuilder />
        </section>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        {canManageAgents && (
          <section className="min-w-0 rounded-2xl border border-surface-border bg-surface-raised p-5 sm:p-6">
            <EmbedCode />
          </section>
        )}
        <TestPanel />
      </div>
    </main>
  );
}
