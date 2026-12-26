// src/pages/agents/AgentDetail.tsx
import { useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { useAgent } from "../../hooks/useAgents";
import { useRole } from "../../hooks/useRole";
import { Settings } from "./tabs/Settings";

export function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canManageAgents } = useRole();
  const { data: agent, isLoading } = useAgent(id!);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="p-8 animate-pulse space-y-3">
        <div className="h-4 bg-white/5 rounded w-32" />
        <div className="h-3 bg-white/5 rounded w-20" />
      </div>
    );
  }

  if (!agent) return null;


  return (
    <div className="flex flex-col min-h-full">

      {/* ── Page header ─────────────────────────────────────────── */}
      <div className="px-8 pt-8 border-b border-surface-border">
        <button
          onClick={() => navigate("/agents")}
          className="flex items-center gap-2 text-white/25 hover:text-white/55
                     text-sm mb-5 transition-colors"
        >
          <i className="ti ti-arrow-left text-sm" aria-hidden="true" />
          Agents
        </button>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-xl font-medium text-white">{agent.name}</h1>
            <span className={`shrink-0 text-[11px] px-2 py-0.5 rounded-full font-medium ${agent.isActive
              ? "bg-emerald-500/10 text-emerald-400"
              : "bg-white/5 text-white/25"
              }`}>
              {agent.isActive ? "Active" : "Inactive"}
            </span>
          </div>
          {canManageAgents && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-white/60 transition-colors hover:border-white/20 hover:bg-white/5 hover:text-white"
            >
              <i className="ti ti-settings" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 px-5 py-6 sm:px-8">
        <Outlet context={{ agent }} />
      </div>

      {settingsOpen && canManageAgents && (
        <Settings agent={agent} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}