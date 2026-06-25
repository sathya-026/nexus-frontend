// src/components/auth/AuthLayout.tsx
/**
 * Split-screen wrapper shared by Login and Register.
 * Left  → brand panel (static)
 * Right → form slot (children)
 */
import type { ReactNode } from "react";

const FEATURES = [
  // { icon: "⬡", label: "Multi-agent orchestration" },
  { icon: "⬡", label: "RAG-powered knowledge base" },
  { icon: "⬡", label: "Embeddable on any website"  },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex font-sans bg-surface text-white">

      {/* ── Left: brand panel ─────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between
                      p-12 border-r border-surface-border relative overflow-hidden">

        {/* Subtle radial glow behind the wordmark */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px]
                          rounded-full opacity-[0.06]
                          bg-amber-500 blur-[120px]" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <span className="font-display text-2xl font-light tracking-wide text-white/90">
            Nexus
          </span>
        </div>

        {/* Hero copy */}
        <div className="relative z-10 space-y-8">
          <h1 className="font-display text-[3.5rem] leading-[1.1] font-light text-white">
            Agents that<br />
            <em className="not-italic text-amber-400">work for you.</em>
          </h1>
          <p className="text-white/40 text-sm leading-relaxed max-w-xs font-light">
            Configure autonomous agents, embed them anywhere, and let them
            handle the conversations while you focus on building.
          </p>

          <ul className="space-y-3">
            {FEATURES.map((f) => (
              <li key={f.label} className="flex items-center gap-3 text-sm text-white/50">
                <span className="text-amber-400/70 text-xs">◆</span>
                {f.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="relative z-10 text-white/20 text-xs">
          © {new Date().getFullYear()} Nexus
        </p>
      </div>

      {/* ── Right: form panel ─────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-16">
        <div className="w-full max-w-sm">
          {/* Mobile-only logo */}
          <span className="lg:hidden block font-display text-xl font-light mb-10 text-white/90">
            Nexus
          </span>
          {children}
        </div>
      </div>

    </div>
  );
}