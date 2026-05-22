// src/components/layout/Shell.tsx
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";

export default function Shell() {
  return (
    <div className="flex min-h-screen bg-[#0c0c18] font-sans">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}