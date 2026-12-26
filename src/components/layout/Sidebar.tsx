// src/components/layout/Sidebar.tsx
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { useRole } from "../../hooks/useRole";

const NAV = [
  { to: "/agents", label: "Agents", icon: "ti-cpu" },
  { to: "/mcp", label: "MCP", icon: "ti-plug" },
  // { to: "/analytics", label: "Analytics", icon: "ti-chart-bar" },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const { canManageTeam } = useRole();

  const navigate = useNavigate();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${isActive
      ? "bg-amber-500/10 text-amber-400"
      : "text-white/35 hover:text-white/65 hover:bg-white/5"
    }`;

  return (
    <aside className="w-[220px] shrink-0 flex flex-col bg-surface
                      border-r border-surface-border h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 h-14 flex items-center border-b border-surface-border shrink-0">
        <span className="font-display text-lg font-light tracking-wide text-white/90">
          Nexus
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={linkClass}
          >
            <i className={`ti ${icon} text-base shrink-0`} aria-hidden="true" />
            {label}
          </NavLink>
        ))}

        {/* Team is visible to admins and owners only */}
        {canManageTeam && (
          <NavLink to="/team" className={linkClass}> <i className={`ti ti-user text-base shrink-0`} aria-hidden="true" />Team</NavLink>
        )}
      </nav>

      {/* User section */}
      <div className="px-2.5 py-3 border-t border-surface-border shrink-0">
        <div className="flex items-center gap-2.5 px-3 py-2 mb-0.5">
          <div className="w-6 h-6 rounded-full bg-amber-500/15 flex items-center
                          justify-center text-amber-400/80 text-xs font-medium shrink-0">
            {user?.email?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-white/50 truncate">{user?.email}</p>
            <p className="text-[10px] text-white/20 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={() => { logout(); navigate("/login"); }}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg
                     text-xs text-white/25 hover:text-white/45 hover:bg-white/5 transition-colors"
        >
          <i className="ti ti-logout text-sm" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </aside>
  );
}