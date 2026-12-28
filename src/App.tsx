// src/App.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { PublicOnlyRoute } from "./auth/PublicOnlyRoute";
import Shell from "./components/layout/Shell";

import InviteAccept from "./components/InviteAccept";
import { ToastProvider } from "./components/toast/ToastProvider";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { AgentDetail } from "./pages/agents/AgentDetail";
import { AgentList } from "./pages/agents/AgentList";
import { AgentWorkspace } from "./pages/agents/AgentWorkspace";
import { Analytics } from "./pages/analytics/Analytics";
import Team from "./pages/team/Team";
import { Mcp } from "./pages/Mcp";

const getStatusCode = (error: unknown): number | undefined => {
  const err = error as any;
  return err?.response?.status ?? err?.status;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // Prevents duplicate refetches across components for 1 min
      refetchOnWindowFocus: false, // Stops 6-7 requests firing every time you switch tabs
      retry: (failureCount, error) => {
        const status = getStatusCode(error);
        if (status === 401 || status === 403) return false;
        // On Render 429 (hibernate-rate-limited), retry once after a pause instead of flooding
        if (status === 429) return failureCount < 1;
        return failureCount < 2;
      },
      retryDelay: (attemptIndex, error) => {
        const status = getStatusCode(error);
        // Give Render's Free-tier container 15s to finish booting before retrying
        if (status === 429) return 15_000;
        return Math.min(1000 * 2 ** attemptIndex, 10_000);
      },
    },
    mutations: {
      retry: (failureCount, error) => {
        const status = getStatusCode(error);
        if (status === 429) return failureCount < 1;
        return false;
      },
      retryDelay: 15_000,
    },
  },
});


export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              {/* Public */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
              </Route>

              <Route path="/invite/accept" element={<InviteAccept />} />

              {/* Protected — all inside the Shell layout */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Shell />}>
                  <Route index element={<Navigate to="/agents" replace />} />
                  <Route path="/agents" element={<AgentList />} />
                  <Route path="/agents/new" element={<AgentList />} />
                  {/* AgentDetail hosts the unified workspace and settings modal. */}
                  <Route path="/agents/:id" element={<AgentDetail />}>
                  <Route index element={<AgentWorkspace />} />
                  </Route>
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/mcp" element={<Mcp />} />
                  <Route path="/team" element={<Team />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/agents" replace />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
