// src/api/analytics.ts
import { api } from "./axios";
import type { AnalyticsSummary } from "../types";

export const analyticsApi = {
  getSummary: (agentId: string) =>
    api.get<AnalyticsSummary>(`/analytics/summary?agentId=${agentId}`).then((r) => r.data),
};