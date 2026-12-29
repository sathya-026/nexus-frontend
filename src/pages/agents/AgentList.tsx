// src/pages/agents/AgentList.tsx
import { useLocation, useNavigate } from "react-router-dom";
import { useAgents, useDeleteAgent } from "../../hooks/useAgents";
import type { Agent } from "../../types";
import { ConfirmDeleteModal } from "../../components/ConfirmDeleteModal";
import { useState } from "react";
import { AgentCreate } from "./AgentCreate";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { PageContainer } from "../../components/layout/PageContainer";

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

function AgentCard({ agent, onDelete }: { agent: Agent; onDelete: () => void }) {
  const navigate = useNavigate();
  return (
    <Card className="flex flex-col hover:border-tint/10 transition-colors">
      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-fg text-sm font-medium leading-snug truncate">
          {agent.name}
        </h3>
        <Badge tone={agent.isActive ? "success" : "neutral"}>
          {agent.isActive ? "Active" : "Inactive"}
        </Badge>
      </div>

      {/* System prompt preview */}
      <p className="text-fg-subtle text-xs leading-relaxed line-clamp-2 flex-1 mb-4">
        {agent.systemPrompt || "No system prompt configured."}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-surface-border">
        <span className="text-fg-subtle text-xs">{timeAgo(agent.createdAt)}</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/agents/${agent.id}`)}
          >
            Configure
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            aria-label="Delete agent"
          >
            <i className="ti ti-trash text-sm" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-surface-raised border border-surface-border rounded-xl p-5 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="h-4 bg-tint/5 rounded w-28" />
        <div className="h-4 bg-tint/5 rounded-full w-14" />
      </div>
      <div className="h-3 bg-tint/5 rounded mb-1.5" />
      <div className="h-3 bg-tint/5 rounded w-2/3 mb-4" />
      <div className="flex justify-between pt-3 border-t border-surface-border">
        <div className="h-3 bg-tint/5 rounded w-16" />
        <div className="h-6 bg-tint/5 rounded-lg w-20" />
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
      <h3 className="text-fg-secondary text-sm font-medium mb-1.5">No agents yet</h3>
      <p className="text-fg-subtle text-xs max-w-[240px] leading-relaxed mb-6">
        Create your first agent to start deploying AI-powered conversations.
      </p>
      <Button
        variant="primary"
        size="sm"
        onClick={() => navigate("/agents/new")}
      >
        Create first agent
      </Button>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────


export function AgentList() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: agents = [], isLoading } = useAgents();
  const deleteMutation = useDeleteAgent();
  const [pendingDelete, setPendingDelete] = useState<Agent | null>(null);

  return (
    <PageContainer>
      <div className="mb-8">
        <PageHeader
          title="Agents"
          description={`${agents.length} agent${agents.length !== 1 ? "s" : ""} in your workspace`}
          actions={
            <Button variant="primary" onClick={() => navigate("/agents/new")}>
              <i className="ti ti-plus text-sm" aria-hidden="true" />
              New agent
            </Button>
          }
        />
      </div>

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
    </PageContainer>
  );
}
