import type { ComponentProps } from "react";
import { cn } from "../ui/cn";

export function PageContainer({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full min-w-0 px-5 py-6 sm:px-8 sm:py-8", className)}
      {...props}
    />
  );
}
