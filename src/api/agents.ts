// src/api/agents.ts
import type { Agent } from "../types";
import { api } from "./axios";
import type { CreateAgentRequest, EmbedCodeResponse, UpdateAgentRequest } from "./types";

export const agentsApi = {
  list: () =>
    api.get<Agent[]>("/agents").then((r) => r.data),

  get: (id: string) =>
    api.get<Agent>(`/agents/${id}`).then((r) => r.data),

  create: (data: CreateAgentRequest) =>
    api.post<Agent>("/agents", data).then((r) => r.data),

  update: (id: string, data: UpdateAgentRequest) =>
    api.patch<Agent>(`/agents/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/agents/${id}`),

  getEmbedCode: (id: string) =>
    api.post<EmbedCodeResponse>(`/agents/${id}/embed`, { nestUrl: import.meta.env.VITE_API_URL, agentCoreUrl: import.meta.env.VITE_AGENT_CORE_URL }).then((r) => r.data),
};