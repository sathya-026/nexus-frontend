// src/components/LoadingScreen.tsx
import { Skeleton } from "./ui/Skeleton";

export function LoadingScreen({ label }: { label?: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-app"
      role="status"
      aria-label={label ?? "Loading application"}
    >
      <Skeleton className="h-7 w-24" />
      <Skeleton className="h-3 w-36" />
    </div>
  );
}