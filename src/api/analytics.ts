// src/api/analytics.ts
import { api } from "./axios";
import type { AnalyticsSummary } from "../types";

export const analyticsApi = {
  getSummary: (agentId: string, days: number = 30) =>
    api.get<AnalyticsSummary>(`/analytics/summary?agentId=${agentId}`).then((r) => r.data),
};