import type { ComponentProps } from "react";
import { cn } from "./cn";

type SkeletonProps = ComponentProps<"div">;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded bg-fill motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

export function AgentCardSkeleton() {
  return (
    <div className="flex flex-col rounded-xl border border-surface-border bg-surface-raised p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-14 rounded-full" />
      </div>
      <div className="mb-4 flex-1 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="flex items-center justify-between border-t border-surface-border pt-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-6 w-20 rounded-lg" />
      </div>
    </div>
  );
}

export function DocumentListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading documents">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex min-h-16 items-start gap-3 rounded-lg border border-surface-border bg-surface-raised px-4 py-3"
        >
          <Skeleton className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function ToolListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading tools">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex min-h-16 items-center gap-3 rounded-lg border border-surface-border bg-surface-raised px-4 py-3"
        >
          <Skeleton className="h-5 w-12 rounded" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function AnalyticsStatSkeleton() {
  return (
    <div className="space-y-2 rounded-xl border border-surface-border bg-surface-raised p-5">
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="h-7 w-16" />
      <Skeleton className="h-3 w-24" />
    </div>
  );
}

export function AnalyticsChartSkeleton() {
  return (
    <Skeleton className="h-[220px] w-full rounded-lg" />
  );
}

export function TeamTableSkeleton({ rows = 4, ...props }: { rows?: number } & ComponentProps<"div">) {
  return (
    <div className="overflow-hidden rounded-xl border border-tint/[0.08]" {...props}>
      <div className="hidden grid-cols-[2fr_1fr_1fr_2fr] gap-6 border-b border-tint/[0.06] bg-tint/[0.03] px-6 py-4 md:grid">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-20 justify-self-end" />
      </div>
      <div className="divide-y divide-tint/[0.05]">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex min-h-20 flex-col gap-3 p-4 md:min-h-16 md:flex-row md:items-center md:gap-6 md:px-6">
            <Skeleton className="h-4 w-48 max-w-full md:flex-[2]" />
            <Skeleton className="h-6 w-16 rounded-full md:flex-1" />
            <Skeleton className="h-3 w-24 md:flex-1" />
            <div className="flex gap-2 md:ml-auto">
              <Skeleton className="h-8 w-16 rounded-lg" />
              <Skeleton className="h-8 w-16 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmbedCodeSkeleton() {
  return (
    <div className="max-w-2xl space-y-8" role="status" aria-label="Loading embed code">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-3 w-48" />
      </div>
      {[0, 1].map((section) => (
        <div key={section} className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-56 max-w-full" />
          <div className="overflow-hidden rounded-xl border border-surface-border">
            <div className="flex h-10 items-center justify-between border-b border-surface-border bg-surface-raised px-4">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-32 rounded-none bg-app" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AgentDetailSkeleton() {
  return (
    <div className="mx-auto w-full min-w-0 px-5 py-6 sm:px-8 sm:py-8" role="status" aria-label="Loading agent workspace">
      <Skeleton className="mb-5 h-4 w-20" />
      <div className="mb-6 flex items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="h-6 w-48 max-w-[50vw]" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <div className="space-y-6 py-6">
        <div className="space-y-3 rounded-2xl border border-surface-border bg-surface-raised p-6">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-6 w-72 max-w-full" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-2/3 max-w-xl" />
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-surface-border bg-surface-raised p-6">
            <Skeleton className="h-5 w-36" />
            <DocumentListSkeleton rows={2} />
          </div>
          <div className="space-y-4 rounded-2xl border border-surface-border bg-surface-raised p-6">
            <Skeleton className="h-5 w-20" />
            <ToolListSkeleton rows={2} />
          </div>
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <div className="rounded-2xl border border-surface-border bg-surface-raised p-6">
            <Skeleton className="mb-5 h-5 w-28" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
          <div className="rounded-2xl border border-surface-border bg-surface-raised p-6">
            <Skeleton className="mb-5 h-5 w-24" />
            <Skeleton className="h-56 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function McpServerListSkeleton(props: ComponentProps<"div">) {
  return (
    <div className="space-y-8" {...props}>
      {[0, 1].map((section) => (
        <section key={section}>
          <div className="mb-3 space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
          <div className="space-y-3">
            {[0, 1].map((card) => (
              <div key={card} className="space-y-4 rounded-xl border border-surface-border bg-surface-raised p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-64 max-w-full" />
                  </div>
                  <Skeleton className="h-8 w-16 rounded-lg" />
                </div>
                <div className="space-y-2 border-t border-surface-border pt-4">
                  <Skeleton className="h-3 w-32" />
                  <ToolListSkeleton rows={1} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
