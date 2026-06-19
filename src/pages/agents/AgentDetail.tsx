// src/pages/agents/AgentDetail.tsx
import { useMemo } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { useAgent } from "../../hooks/useAgents";
import { useRole } from "../../hooks/useRole";

const TABS = [
  { to: "test", label: "Test panel", icon: "ti-message-circle" },
  { to: "knowledge", label: "Knowledge base", icon: "ti-files" },
  { to: "tools", label: "Tools", icon: "ti-plug" },
  { to: "embed", label: "Embed", icon: "ti-code" },
  { to: "settings", label: "Settings", icon: "ti-settings" },
];

export function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canManageAgents, canManageTools } = useRole();
  const { data: agent, isLoading } = useAgent(id!);

  const updatedTabs = useMemo(() => {
    if (!canManageAgents) {
      return TABS.filter((t) => t.to != 'settings' && t.to != 'embed')
    }
    return TABS;
  }, [canManageAgents, canManageTools])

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

        <div className="flex items-center gap-3 mb-5">
          <h1 className="text-white font-medium text-xl">{agent.name}</h1>
          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${agent.isActive
            ? "bg-emerald-500/10 text-emerald-400"
            : "bg-white/5 text-white/25"
            }`}>
            {agent.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Tab nav */}
        <nav className="flex gap-0.5 -mb-px" role="tablist">
          {updatedTabs.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              role="tab"
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2.5 text-sm border-b-2 transition-colors ${isActive
                  ? "border-amber-400 text-amber-400"
                  : "border-transparent text-white/30 hover:text-white/60"
                }`
              }
            >
              <i className={`ti ${icon} text-sm`} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* ── Tab content ─────────────────────────────────────────── */}
      <div className="flex-1 p-8">
        {/*
          agent is passed via Outlet context so each tab can access it
          without re-fetching. Tabs use: useOutletContext<{ agent: Agent }>()
        */}
        <Outlet context={{ agent }} />
      </div>

    </div>
  );
}