// src/auth/AuthContext.tsx
import {
    createContext,
    useContext,
    useState,
    useCallback,
    type ReactNode,
  } from "react";
  import type { User, AuthResponse } from "../types";
  
  interface AuthState {
    user:    User | null;
    token:   string | null;
  }
  
  interface AuthContextValue extends AuthState {
    login:  (res: AuthResponse) => void;
    logout: () => void;
    isAuthenticated: boolean;
  }
  
  const AuthContext = createContext<AuthContextValue | null>(null);
  
  export function AuthProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<AuthState>(() => {
      const token = localStorage.getItem("nexus_token");
      const user  = localStorage.getItem("nexus_user");
      return {
        token,
        user: user ? JSON.parse(user) : null,
      };
    });
  
    const login = useCallback((res: AuthResponse) => {
      localStorage.setItem("nexus_token", res.accessToken);
      localStorage.setItem("nexus_user",  JSON.stringify(res.user));
      setState({ token: res.accessToken, user: res.user });
    }, []);
  
    const logout = useCallback(() => {
      localStorage.removeItem("nexus_token");
      localStorage.removeItem("nexus_user");
      setState({ token: null, user: null });
    }, []);
  
    return (
      <AuthContext.Provider
        value={{ ...state, login, logout, isAuthenticated: !!state.token }}
      >
        {children}
      </AuthContext.Provider>
    );
  }
  
  // eslint-disable-next-line react-refresh/only-export-components
  export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
  }