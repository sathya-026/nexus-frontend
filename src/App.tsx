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
import { AgentCreate } from "./pages/agents/AgentCreate";
import { AgentDetail } from "./pages/agents/AgentDetail";
import { AgentList } from "./pages/agents/AgentList";
import { EmbedCode } from "./pages/agents/tabs/EmbedCode";
import { KnowledgeBase } from "./pages/agents/tabs/KnowledgeBase";
import { Settings } from "./pages/agents/tabs/Settings";
import { TestPanel } from "./pages/agents/tabs/TestPanel";
import { ToolBuilder } from "./pages/agents/tabs/ToolBuilder";
import { Analytics } from "./pages/analytics/Analytics";
import Team from "./pages/team/Team";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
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
                  <Route path="/agents/new" element={<AgentCreate />} />
                  {/*
                  AgentDetail uses nested tabs.
                  Each tab is its own route so the URL reflects the active tab —
                  useful for sharing links and browser back navigation.
                */}
                  <Route path="/agents/:id" element={<AgentDetail />}>
                    <Route index element={<Navigate to="knowledge" replace />} />
                    <Route path="test" element={<TestPanel />} />
                    <Route path="knowledge" element={<KnowledgeBase />} />
                    <Route path="tools" element={<ToolBuilder />} />
                    <Route path="embed" element={<EmbedCode />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>
                  <Route path="/analytics" element={<Analytics />} />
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
