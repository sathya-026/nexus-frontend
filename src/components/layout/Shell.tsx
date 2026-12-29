// src/components/layout/Shell.tsx
import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";

function getSidebarSection(pathname: string): string {
  return pathname.startsWith("/agents") ? "/agents" : pathname;
}

export default function Shell() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const sidebarSection = getSidebarSection(pathname);

  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [sidebarSection]);

  return (
    <div className="flex min-h-screen bg-app text-fg font-sans">
      <Sidebar />
      <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto [scrollbar-gutter:stable]">
        <Outlet />
      </main>
    </div>
  );
}