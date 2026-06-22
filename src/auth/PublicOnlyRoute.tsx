import { Navigate, Outlet } from "react-router-dom";
import { LoadingScreen } from "../components/LoadingScreen";
import { useAuth } from "./AuthContext";

export function PublicOnlyRoute() {
    const { user, loading } = useAuth();

    if (loading) return <LoadingScreen />;

    return user
        ? <Navigate to="/" replace />
        : <Outlet />;
}