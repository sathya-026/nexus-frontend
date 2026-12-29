// src/pages/Login.tsx
import { Button } from "../components/ui/Button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/auth/AuthLayout";
import { authSchemas, type LoginFormData } from "../types/schemas";

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({ resolver: zodResolver(authSchemas.login) });

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    try {
      await login(data.email, data.password);
      navigate("/agents");
    } catch (err: any) {
      setServerError(err?.response?.data?.message ?? "Invalid email or password");
    }
  };

  return (
    <AuthLayout>
      {/* Heading */}
      <div className="mb-8">
        <h2 className="font-display text-3xl font-light text-fg mb-1">
          Welcome back
        </h2>
        <p className="text-fg-muted text-sm">Sign in to your workspace</p>
      </div>

      {/* Server error */}
      {serverError && (
        <div className="mb-5 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-danger-fg text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

        {/* Email */}
        <div>
          <label className="block text-xs text-fg-muted mb-1.5 font-medium tracking-wide uppercase">
            Email
          </label>
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            className={`w-full bg-surface-raised border rounded-lg px-4 py-2.5
                        text-sm text-fg placeholder-fg-subtle
                        focus:outline-none focus:ring-1 transition-colors
                        ${errors.email
                ? "border-red-500/50 focus:ring-red-500/30"
                : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
              }`}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs text-danger-fg">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs text-fg-muted mb-1.5 font-medium tracking-wide uppercase">
            Password
          </label>
          <div className="relative">
            <input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`w-full bg-surface-raised border rounded-lg px-4 py-2.5 pr-10
                          text-sm text-fg placeholder-fg-subtle
                          focus:outline-none focus:ring-1 transition-colors
                          ${errors.password
                  ? "border-red-500/50 focus:ring-red-500/30"
                  : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
                }`}
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-secondary
                         focus:outline-none transition-colors"
            >
              {showPassword ? "Hide" : "Show"}
            </Button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-danger-fg">{errors.password.message}</p>
          )}
        </div>

        {/* Submit + Links */}
        <div className="pt-2">
          <Button variant="unstyled" size="none"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-amber-400 to-orange-400 text-on-accent font-medium
                       py-2.5 rounded-lg hover:shadow-lg hover:shadow-amber-400/20
                       disabled:opacity-50 transition-all"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </div>

        <p className="text-center text-sm text-fg-muted">
          Don't have an account?{" "}
          <Link to="/register" className="text-amber-400 hover:text-amber-300 transition-colors">
            Create one
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}