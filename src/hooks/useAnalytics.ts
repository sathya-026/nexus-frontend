// src/hooks/useAnalytics.ts
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "../api/analytics";

export function useAnalyticsSummary(agentId: string, days: number) {
  return useQuery({
    queryKey:  ["analytics", agentId, days],
    queryFn:   () => analyticsApi.getSummary(agentId, days),
    enabled:   !!agentId,
    staleTime: 60_000,
  });
}