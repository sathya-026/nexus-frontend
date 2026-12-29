// src/pages/Register.tsx
import { Button } from "../components/ui/Button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/auth/AuthLayout";
import { Field, Input } from "../components/ui/Field";
import { authSchemas, type RegisterFormData } from "../types/schemas";

export function Register() {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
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
      await registerUser(name, email, password);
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
      <div className="mb-8">
        <h2 className="font-display text-3xl font-light text-fg mb-1">
          Create your workspace
        </h2>
        <p className="text-fg-muted text-sm">Deploy your first agent in minutes</p>
      </div>

      {/* Server error */}
      {serverError && (
        <div className="mb-5 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-danger-fg text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

        <Field label="Organisation name" error={errors.name?.message}>
          <Input
            {...register("name")}
            type="text"
            autoComplete="organization"
            placeholder="Acme Corp"
            aria-invalid={!!errors.name}
          />
        </Field>

        <Field label="Email" error={errors.email?.message}>
          <Input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={!!errors.email}
          />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <Input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              aria-invalid={!!errors.password}
              className="pr-10"
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-secondary"
            >
              {showPassword ? "Hide" : "Show"}
            </Button>
          </div>
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <Input
            {...register("confirmPassword")}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            aria-invalid={!!errors.confirmPassword}
          />
        </Field>

        <div className="pt-2">
          <Button variant="unstyled" size="none"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-amber-400 to-orange-400 text-on-accent font-medium
                       py-2.5 rounded-lg hover:shadow-lg hover:shadow-amber-400/20
                       disabled:opacity-50 transition-all"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </Button>
        </div>

        <p className="text-center text-sm text-fg-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-amber-400 hover:text-amber-300 transition-colors">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}