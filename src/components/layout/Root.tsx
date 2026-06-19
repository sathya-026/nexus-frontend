import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../../api/auth";
import { useAuth } from "../../auth/AuthContext";


export default function Root({ children }: { children: React.ReactNode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { loading, setUserState, user } = useAuth();

    useEffect(() => {
        // Handler: Redirects user to login when refresh token is expired.
        const handler = () => navigate('/login');
        window.addEventListener('auth-expired', handler);

        return () => {
            window.removeEventListener('auth-expired', handler);
        };
    }, [navigate]);

    useEffect(() => {
        // On mount: the access_token cookie is sent automatically.
        // GET /auth/me returns the user or 401 if unauthenticated.
        authApi
            .me()
            .then((res) => setUserState(res))
            .catch(() => setUserState())
    }, [setUserState]);

    useEffect(() => {
        if (!loading && user && location.pathname === "/login") {
            navigate("/", { replace: true });
        }
    }, [loading, location.pathname, navigate, user]);

    return (
        <>{children}</>
    );
}
