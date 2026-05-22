// src/api/tools.ts
import { api } from "./axios";
import type { Tool } from "../types";

export const toolsApi = {
  list: (agentId: string) =>
    api.get<Tool[]>(`/agents/${agentId}/tools`).then((r) => r.data),

  create: (agentId: string, data: Partial<Tool>) =>
    api.post<Tool>(`/agents/${agentId}/tools`, data).then((r) => r.data),

  update: (agentId: string, toolId: number, data: Partial<Tool>) =>
    api.patch<Tool>(`/agents/${agentId}/tools/${toolId}`, data).then((r) => r.data),

  delete: (agentId: string, toolId: number) =>
    api.delete(`/agents/${agentId}/tools/${toolId}`),
};