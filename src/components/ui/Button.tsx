import type { ComponentProps } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "unstyled";
export type ButtonSize = "sm" | "md" | "none";

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-line text-fg-secondary hover:border-line-strong hover:bg-fill hover:text-fg",
  ghost: "text-fg-muted hover:bg-fill hover:text-fg",
  danger: "bg-danger text-white hover:brightness-110",
  unstyled: "",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  none: "",
};

export function Button({
  variant = "secondary", size = "md", loading = false,
  type = "button", className, disabled, children, ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:opacity-40",
        variant === "unstyled" ? "" : "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors",
        VARIANTS[variant], SIZES[size], className,
      )}
      {...props}
    >
      {loading && <i className="ti ti-loader-2 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
