import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

const CONTROL =
  "w-full rounded-lg border border-line bg-fill px-3 py-2 text-sm text-fg outline-none transition-colors " +
  "placeholder:text-fg-subtle focus:border-accent focus:ring-2 focus:ring-accent/20 " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(CONTROL, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(CONTROL, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(CONTROL, "[&>option]:bg-surface", className)} {...props} />;
}

export interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-fg-secondary">{label}</span>
      {children}
      {error ? (
        <span className="block text-xs text-danger-fg">{error}</span>
      ) : (
        hint && <span className="block text-xs text-fg-muted">{hint}</span>
      )}
    </label>
  );
}
