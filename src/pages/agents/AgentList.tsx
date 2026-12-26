// src/pages/agents/AgentList.tsx
import { useLocation, useNavigate } from "react-router-dom";
import { useAgents, useDeleteAgent } from "../../hooks/useAgents";
import type { Agent } from "../../types";
import { ConfirmDeleteModal } from "../../components/ConfirmDeleteModal";
import { useState } from "react";
import { AgentCreate } from "./AgentCreate";

// Simple relative time without a dependency
function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d    = Math.floor(diff / 86_400_000);
  if (d === 0)  return "Today";
  if (d === 1)  return "Yesterday";
  if (d < 30)   return `${d} days ago`;
  const m = Math.floor(d / 30);
  return `${m} month${m > 1 ? "s" : ""} ago`;
}

// ── Sub-components ──────────────────────────────────────────────────────────

function PageHeader({ count }: { count: number }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between mb-8">
      <div>
        <h1 className="text-white font-medium text-xl">Agents</h1>
        <p className="text-white/30 text-sm mt-0.5">
          {count} agent{count !== 1 ? "s" : ""} in your workspace
        </p>
      </div>
      <button
        onClick={() => navigate("/agents/new")}
        className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                   text-surface text-sm font-medium rounded-lg transition-colors"
      >
        <i className="ti ti-plus text-sm" aria-hidden="true" />
        New agent
      </button>
    </div>
  );
}

function AgentCard({ agent, onDelete }: { agent: Agent; onDelete: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col bg-surface-raised border border-surface-border
                    rounded-xl p-5 hover:border-white/10 transition-colors">
      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-white text-sm font-medium leading-snug truncate">
          {agent.name}
        </h3>
        <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full font-medium ${
          agent.isActive
            ? "bg-emerald-500/10 text-emerald-400"
            : "bg-white/5 text-white/25"
        }`}>
          {agent.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {/* System prompt preview */}
      <p className="text-white/25 text-xs leading-relaxed line-clamp-2 flex-1 mb-4">
        {agent.systemPrompt || "No system prompt configured."}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-surface-border">
        <span className="text-white/20 text-xs">{timeAgo(agent.createdAt)}</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(`/agents/${agent.id}`)}
            className="px-3 py-1.5 text-xs text-white/45 hover:text-white/70
                       hover:bg-white/5 rounded-lg transition-colors"
          >
            Configure
          </button>
          <button
            onClick={onDelete}
            aria-label="Delete agent"
            className="p-1.5 text-white/20 hover:text-red-400 hover:bg-red-500/10
                       rounded-lg transition-colors"
          >
            <i className="ti ti-trash text-sm" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-surface-raised border border-surface-border rounded-xl p-5 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="h-4 bg-white/5 rounded w-28" />
        <div className="h-4 bg-white/5 rounded-full w-14" />
      </div>
      <div className="h-3 bg-white/5 rounded mb-1.5" />
      <div className="h-3 bg-white/5 rounded w-2/3 mb-4" />
      <div className="flex justify-between pt-3 border-t border-surface-border">
        <div className="h-3 bg-white/5 rounded w-16" />
        <div className="h-6 bg-white/5 rounded-lg w-20" />
      </div>
    </div>
  );
}

function EmptyState() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center py-28 text-center">
      <div className="w-12 h-12 rounded-2xl bg-amber-500/8 border border-amber-500/15
                      flex items-center justify-center mb-4">
        <i className="ti ti-cpu text-lg text-amber-400/60" aria-hidden="true" />
      </div>
      <h3 className="text-white/60 text-sm font-medium mb-1.5">No agents yet</h3>
      <p className="text-white/25 text-xs max-w-[240px] leading-relaxed mb-6">
        Create your first agent to start deploying AI-powered conversations.
      </p>
      <button
        onClick={() => navigate("/agents/new")}
        className="px-4 py-2 bg-amber-500 hover:bg-amber-400
                   text-surface text-xs font-medium rounded-lg transition-colors"
      >
        Create first agent
      </button>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────


export function AgentList() {
  const location = useLocation();
  const { data: agents = [], isLoading } = useAgents();
  const deleteMutation = useDeleteAgent();
  const [pendingDelete, setPendingDelete] = useState<Agent | null>(null);

  return (
    <div className="p-8">
      <PageHeader count={agents.length} />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : agents.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onDelete={() => setPendingDelete(agent)}
            />
          ))}
        </div>
      )}

      {pendingDelete && (
        <ConfirmDeleteModal
          itemName={pendingDelete.name}
          itemLabel="agent"
          warning="This will permanently delete the agent, its knowledge base, tools, and conversation history. This action cannot be undone."
          onConfirm={() => deleteMutation.mutateAsync(pendingDelete.id)}
          onClose={() => setPendingDelete(null)}
        />
      )}

      {location.pathname === "/agents/new" && <AgentCreate />}
    </div>
  );
}
