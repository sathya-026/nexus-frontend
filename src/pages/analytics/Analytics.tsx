// src/pages/analytics/Analytics.tsx
import { Button } from "../../components/ui/Button";
import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar,
} from "recharts";
import { useAgents } from "../../hooks/useAgents";
import { useAnalyticsSummary } from "../../hooks/useAnalytics";
import type { DailyVolume } from "../../types";
import { PageContainer } from "../../components/layout/PageContainer";
import { AnalyticsChartSkeleton, AnalyticsStatSkeleton, Skeleton } from "../../components/ui/Skeleton";

// ── Constants ───────────────────────────────────────────────────────────────

const RANGES = [
  { label: "7 days", value: 7 },
  { label: "30 days", value: 30 },
  { label: "90 days", value: 90 },
];

// ── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-surface-raised border border-surface-border rounded-xl p-5">
      <p className="text-fg-muted text-xs uppercase tracking-wider font-medium mb-2">
        {label}
      </p>
      <p className={`text-2xl font-light ${accent ? "text-accent-fg" : "text-fg"}`}>
        {value}
      </p>
      {sub && <p className="text-fg-subtle text-xs mt-1">{sub}</p>}
    </div>
  );
}

const CustomTooltip = ({
  active, payload, label,
}: {
  active?: boolean;
  payload?: any[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-raised border border-surface-border rounded-lg px-3 py-2.5
                    text-xs shadow-xl">
      <p className="text-fg-muted mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <span className="text-fg">{p.value?.toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
};

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-48 text-fg-subtle text-sm">
      {message}
    </div>
  );
}

// ── Formatters ──────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function fmtTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function fmtPct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function fmtMs(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}s` : `${Math.round(n)}ms`;
}

// ── Page ────────────────────────────────────────────────────────────────────

export function Analytics() {
  const { data: agents = [], isLoading: agentsLoading } = useAgents();
  const [agentId, setAgentId] = useState<string>("");
  const [days, setDays] = useState(30);

  // Default to first agent once loaded
  const resolvedAgentId = agentId || agents[0]?.id || "";

  const {
    data: summary,
    isLoading: summaryLoading,
    isError,
  } = useAnalyticsSummary(resolvedAgentId);

  const isLoading = agentsLoading || summaryLoading;

  const chartData: DailyVolume[] = (summary?.dailyVolume ?? []).map((d) => ({
    ...d,
    date: fmtDate(d.date),
  }));

  return (
    <PageContainer>

      {/* ── Page header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-fg font-medium text-xl">Analytics</h1>
          <p className="text-fg-muted text-sm mt-0.5">
            Conversation volume, token usage, and retrieval performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Agent picker */}
          {agentsLoading ? (
            <div role="status" aria-label="Loading agents">
              <Skeleton className="h-9 w-48 rounded-lg" />
            </div>
          ) : (
            <select
              value={resolvedAgentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="w-48 min-w-0 max-w-full bg-surface-raised border border-surface-border text-fg-secondary
                         text-sm rounded-lg px-3 py-2 focus:outline-none
                         focus:border-amber-400/40 transition-colors cursor-pointer"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}

          {/* Range picker */}
          <div className="flex items-center bg-surface-raised border border-surface-border
                          rounded-lg overflow-hidden">
            {RANGES.map((r) => (
              <Button variant="unstyled" size="none"
                key={r.value}
                onClick={() => setDays(r.value)}
                className={`px-3 py-2 text-xs transition-colors ${days === r.value
                    ? "bg-amber-500/15 text-accent-fg"
                    : "text-fg-muted hover:text-fg-secondary"
                  }`}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {isError && (
        <div className="mb-6 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-danger-fg text-sm">
          Failed to load analytics. Please try again.
        </div>
      )}

      {/* ── Stat cards ────────────────────────────────────────── */}
      <div
        className="grid grid-cols-2 gap-4 mb-8 lg:grid-cols-3 xl:grid-cols-6"
        role={isLoading ? "status" : undefined}
        aria-label={isLoading ? "Loading analytics summary" : undefined}
      >
        {isLoading ? (
          [...Array(6)].map((_, i) => <AnalyticsStatSkeleton key={i} />)
        ) : summary ? (
          <>
            <StatCard
              label="Conversations"
              value={summary.totalConversations.toLocaleString()}
            />
            <StatCard
              label="Messages"
              value={summary.totalMessages.toLocaleString()}
            />
            <StatCard
              label="Tokens used"
              value={fmtTokens(summary.totalTokens)}
              accent
            />
            <StatCard
              label="RAG hit rate"
              value={fmtPct(summary.ragHitRate)}
              sub="Queries with context"
            />
            <StatCard
              label="Tool failures"
              value={fmtPct(summary.toolFailureRate)}
              sub="Of all tool calls"
            />
            <StatCard
              label="Avg latency"
              value={fmtMs(summary.avgLatencyMs)}
              sub="Per assistant turn"
            />
          </>
        ) : null}
      </div>

      {/* ── Charts ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Conversation volume */}
        <div className="bg-surface-raised border border-surface-border rounded-xl p-5" aria-busy={isLoading}>
          <h2 className="text-fg-secondary text-xs font-medium uppercase tracking-wider mb-5">
            Conversation volume
          </h2>
          {isLoading ? (
            <AnalyticsChartSkeleton />
          ) : chartData.length === 0 ? (
            <EmptyChart message="No data for this period" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ui-line)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--ui-fg-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "var(--ui-fg-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="conversations"
                  name="Conversations"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  fill="url(#convGrad)"
                  dot={false}
                  activeDot={{ r: 3, fill: "#f59e0b" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Daily token usage */}
        <div className="bg-surface-raised border border-surface-border rounded-xl p-5" aria-busy={isLoading}>
          <h2 className="text-fg-secondary text-xs font-medium uppercase tracking-wider mb-5">
            Daily token usage
          </h2>
          {isLoading ? (
            <AnalyticsChartSkeleton />
          ) : chartData.length === 0 ? (
            <EmptyChart message="No data for this period" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ui-line)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--ui-fg-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "var(--ui-fg-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => fmtTokens(v)}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  formatter={(v) => {
                    if (v === undefined || v === null) return ["0", "Tokens"];
                    return [fmtTokens(v as number), "Tokens"];
                  }}
                />
                <Bar
                  dataKey="tokens"
                  name="Tokens"
                  fill="rgba(245,158,11,0.25)"
                  stroke="#f59e0b"
                  strokeWidth={1}
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>
    </PageContainer>
  );
}