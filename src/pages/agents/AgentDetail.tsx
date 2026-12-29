// src/pages/agents/AgentDetail.tsx
import { Button } from "../../components/ui/Button";
import { useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { useAgent } from "../../hooks/useAgents";
import { useRole } from "../../hooks/useRole";
import { Settings } from "./tabs/Settings";
import { PageContainer } from "../../components/layout/PageContainer";

export function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canManageAgents } = useRole();
  const { data: agent, isLoading } = useAgent(id!);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (isLoading) {
    return (
      <PageContainer className="animate-pulse space-y-3">
        <div className="h-4 bg-tint/5 rounded w-32" />
        <div className="h-3 bg-tint/5 rounded w-20" />
      </PageContainer>
    );
  }

  if (!agent) return null;


  return (
    <PageContainer className="flex min-h-full flex-col">

      {/* ── Page header ─────────────────────────────────────────── */}
      <div className="border-b border-surface-border">
        <Button variant="unstyled" size="none"
          onClick={() => navigate("/agents")}
          className="flex items-center gap-2 text-fg-subtle hover:text-fg-secondary
                     text-sm mb-5 transition-colors"
        >
          <i className="ti ti-arrow-left text-sm" aria-hidden="true" />
          Agents
        </Button>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-xl font-medium text-fg">{agent.name}</h1>
            <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full font-medium ${agent.isActive
              ? "bg-emerald-500/10 text-success-fg"
              : "bg-tint/5 text-fg-subtle"
              }`}>
              {agent.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          {canManageAgents && (
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="flex shrink-0 items-center gap-2 rounded-lg border border-tint/10 px-3 py-2 text-sm text-fg-secondary transition-colors hover:border-tint/20 hover:bg-tint/5 hover:text-fg"
            >
              <i className="ti ti-settings" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 py-6">
        <Outlet context={{ agent }} />
      </div>

      {settingsOpen && canManageAgents && (
        <Settings agent={agent} onClose={() => setSettingsOpen(false)} />
      )}
    </PageContainer>
  );
}