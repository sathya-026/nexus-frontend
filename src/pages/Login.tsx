// src/pages/Login.tsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../auth/AuthContext";
import { authApi } from "../api/auth";
import { AuthLayout } from "../components/auth/AuthLayout";

const schema = z.object({
  email:    z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type FormData = z.infer<typeof schema>;

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError]   = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const res = await authApi.login(data);
      login(res);
      navigate("/agents");
    } catch (err: any) {
      setServerError(err?.response?.data?.message ?? "Invalid email or password");
    }
  };

  return (
    <AuthLayout>
      {/* Heading */}
      <div className="mb-8">
        <h2 className="font-display text-3xl font-light text-white mb-1">
          Welcome back
        </h2>
        <p className="text-white/40 text-sm">Sign in to your workspace</p>
      </div>

      {/* Server error */}
      {serverError && (
        <div className="mb-5 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-red-400 text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

        {/* Email */}
        <div>
          <label className="block text-xs text-white/40 mb-1.5 font-medium tracking-wide uppercase">
            Email
          </label>
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            className={`w-full bg-surface-raised border rounded-lg px-4 py-2.5
                        text-sm text-white placeholder-white/20
                        focus:outline-none focus:ring-1 transition-colors
                        ${errors.email
                          ? "border-red-500/50 focus:ring-red-500/30"
                          : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
                        }`}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs text-white/40 mb-1.5 font-medium tracking-wide uppercase">
            Password
          </label>
          <div className="relative">
            <input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`w-full bg-surface-raised border rounded-lg px-4 py-2.5
                          text-sm text-white placeholder-white/20 pr-10
                          focus:outline-none focus:ring-1 transition-colors
                          ${errors.password
                            ? "border-red-500/50 focus:ring-red-500/30"
                            : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
                          }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2
                         text-white/25 hover:text-white/50 transition-colors text-xs"
            >
              {showPassword ? "hide" : "show"}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-red-400">{errors.password.message}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50
                     text-surface font-medium text-sm rounded-lg py-2.5
                     transition-colors duration-150 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {/* Switch to register */}
      <p className="mt-6 text-center text-sm text-white/30">
        Don't have an account?{" "}
        <Link to="/register" className="text-amber-400 hover:text-amber-300 transition-colors">
          Create workspace
        </Link>
      </p>
    </AuthLayout>
  );
}