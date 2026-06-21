// src/hooks/useAnalytics.ts
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "../api/analytics";

export function useAnalyticsSummary(agentId: string) {
  return useQuery({
    queryKey:  ["analytics", agentId],
    queryFn:   () => analyticsApi.getSummary(agentId),
    enabled:   !!agentId,
    staleTime: 60_000,
  });
}