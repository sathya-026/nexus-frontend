// src/api/agents.ts
import { api } from "./axios";
import type { Agent } from "../types";

export const agentsApi = {
  list: () =>
    api.get<Agent[]>("/agents").then((r) => r.data),

  get: (id: string) =>
    api.get<Agent>(`/agents/${id}`).then((r) => r.data),

  create: (data: Partial<Agent>) =>
    api.post<Agent>("/agents", data).then((r) => r.data),

  update: (id: string, data: Partial<Agent>) =>
    api.patch<Agent>(`/agents/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/agents/${id}`),

  getEmbedCode: (id: string) =>
    api.get<{ scriptTag: string; reactComponent: string }>(`/agents/${id}/embed`).then((r) => r.data),
};