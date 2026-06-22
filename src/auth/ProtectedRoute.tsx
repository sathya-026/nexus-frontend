// src/auth/ProtectedRoute.tsx
import { Navigate, Outlet } from "react-router-dom";
import { LoadingScreen } from "../components/LoadingScreen";
import { useAuth } from "./AuthContext";

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (!loading && !!user)
    ? <Outlet />
    : <Navigate to="/login" replace />;
}
