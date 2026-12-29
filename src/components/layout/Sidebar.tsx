// src/components/layout/Sidebar.tsx
import { Button } from "../ui/Button";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { useRole } from "../../hooks/useRole";
import { ThemeToggle } from "../ui/ThemeToggle";

const NAV = [
  { to: "/agents", label: "Agents", icon: "ti-cpu" },
  { to: "/mcp", label: "MCP", icon: "ti-plug" },
  // { to: "/analytics", label: "Analytics", icon: "ti-chart-bar" },
];

export interface SidebarProps {
  /** Drawer state below the lg breakpoint; the sidebar is always shown from lg up */
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const { canManageTeam } = useRole();

  const navigate = useNavigate();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${isActive
      ? "bg-accent-soft text-accent-fg"
      : "text-fg-muted hover:text-fg hover:bg-fill"
    }`;

  return (
    <aside
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) onClose();
      }}
      className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 max-w-[80vw] shrink-0 flex-col border-r border-surface-border bg-surface
                  transition-[translate,visibility] duration-200 motion-reduce:transition-none
                  lg:static lg:visible lg:w-[220px] lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
    >
      {/* Logo */}
      <div className="px-5 h-14 flex items-center border-b border-surface-border shrink-0">
        <span className="font-display text-lg font-light tracking-wide text-fg">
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
        <ThemeToggle />
        <div className="flex items-center gap-2.5 px-3 py-2 mb-0.5">
          <div className="w-6 h-6 rounded-full bg-accent-soft flex items-center
                          justify-center text-accent-fg text-xs font-medium shrink-0">
            {user?.email?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-fg-secondary truncate">{user?.email}</p>
            <p className="text-[10px] text-fg-subtle capitalize">{user?.role}</p>
          </div>
        </div>
        <Button variant="unstyled" size="none"
          onClick={() => { logout(); navigate("/login"); }}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg
                     text-xs text-fg-muted hover:text-fg hover:bg-fill transition-colors"
        >
          <i className="ti ti-logout text-sm" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}