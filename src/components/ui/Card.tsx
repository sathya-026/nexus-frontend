import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("min-w-0 rounded-2xl border border-surface-border bg-surface-raised p-5 sm:p-6", className)}
      {...props}
    />
  );
}
