// src/hooks/useTools.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toolsApi } from "../api/tools";
import type { Tool } from "../types";

export const toolKeys = {
  list: (agentId: string) => ["tools", agentId] as const,
};

export const useTools = (agentId: string) =>
  useQuery({ queryKey: toolKeys.list(agentId), queryFn: () => toolsApi.list(agentId) });

export function useCreateTool(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Tool>) => toolsApi.create(agentId, data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: toolKeys.list(agentId) }),
  });
}

export function useUpdateTool(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Tool> }) =>
      toolsApi.update(agentId, id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: toolKeys.list(agentId) }),
  });
}

export function useDeleteTool(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => toolsApi.delete(agentId, id),
    onSuccess:  () => qc.invalidateQueries({ queryKey: toolKeys.list(agentId) }),
  });
}