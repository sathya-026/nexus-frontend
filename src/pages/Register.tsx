// src/pages/Register.tsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../auth/AuthContext";
import { authApi } from "../api/auth";
import { AuthLayout } from "../components/auth/AuthLayout";
import { authSchemas, type RegisterFormData } from "../types/schemas";

// Reusable field component — keeps the form JSX clean
function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs text-white/40 mb-1.5 font-medium tracking-wide uppercase">
        {label}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
    </div>
  );
}

const inputClass = (hasError: boolean) =>
  `w-full bg-surface-raised border rounded-lg px-4 py-2.5
   text-sm text-white placeholder-white/20
   focus:outline-none focus:ring-1 transition-colors
   ${hasError
     ? "border-red-500/50 focus:ring-red-500/30"
     : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
   }`;

export function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(authSchemas.register),
  });

  const onSubmit = async ({ name, email, password }: RegisterFormData) => {
    setServerError(null);
    try {
      const res = await authApi.register({
        organizationName: name,
        email,
        password,
      });
      login(res);
      navigate("/agents");
    } catch (err: any) {
      setServerError(
        err?.response?.data?.message ?? "Something went wrong. Please try again."
      );
    }
  };

  return (
    <AuthLayout>
      {/* Heading */}
      <div className="mb-8 bg-[#000000]">
        <h2 className="font-display text-3xl font-light text-white mb-1">
          Create your workspace
        </h2>
        <p className="text-white/40 text-sm">Deploy your first agent in minutes</p>
      </div>

      {/* Server error */}
      {serverError && (
        <div className="mb-5 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-red-400 text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

        <Field label="Organisation name" error={errors.name?.message}>
          <input
            {...register("name")}
            type="text"
            autoComplete="organization"
            placeholder="Acme Corp"
            className={inputClass(!!errors.name)}
          />
        </Field>

        <Field label="Email" error={errors.email?.message}>
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            className={inputClass(!!errors.email)}
          />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              className={`${inputClass(!!errors.password)} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <input
            {...register("confirmPassword")}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            className={inputClass(!!errors.confirmPassword)}
          />
        </Field>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-amber-400 to-orange-400 text-black font-medium
                       py-2.5 rounded-lg hover:shadow-lg hover:shadow-amber-400/20
                       disabled:opacity-50 transition-all"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </div>

        <p className="text-center text-sm text-white/40">
          Already have an account?{" "}
          <Link to="/login" className="text-amber-400 hover:text-amber-300 transition-colors">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}