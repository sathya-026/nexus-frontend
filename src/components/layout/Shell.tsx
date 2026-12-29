// src/components/layout/Shell.tsx
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";

function getSidebarSection(pathname: string): string {
  return pathname.startsWith("/agents") ? "/agents" : pathname;
}

export default function Shell() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const sidebarSection = getSidebarSection(pathname);
  const [navOpen, setNavOpen] = useState<boolean>(false);
  const closeNav = useCallback((): void => setNavOpen(false), []);
  const menuRef = useRef<HTMLButtonElement>(null);

  // While the drawer is open: Escape closes it, and it closes if the screen grows to desktop width
  useEffect(() => {
    if (!navOpen) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") closeNav();
    };
    const onResize = (): void => {
      if (desktop.matches) closeNav();
    };
    const menu = menuRef.current;
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      menu?.focus();
    };
  }, [navOpen, closeNav]);

  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [sidebarSection]);

  return (
    <div className="flex h-dvh bg-app text-fg font-sans">
      {navOpen && (
        <div className="fixed inset-0 z-30 bg-overlay lg:hidden" onClick={closeNav} aria-hidden="true" />
      )}
      <Sidebar open={navOpen} onClose={closeNav} />
      <div className="flex min-w-0 flex-1 flex-col" inert={navOpen}>
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-surface-border bg-surface px-3 lg:hidden">
          <button
            ref={menuRef}
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            aria-expanded={navOpen}
            className="flex size-10 items-center justify-center rounded-lg text-fg-secondary hover:bg-fill"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-display text-lg font-light tracking-wide">Nexus</span>
        </header>
        <main ref={mainRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
