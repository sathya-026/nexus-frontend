// src/hooks/useAgents.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { agentsApi } from "../api/agents";
import type { Agent } from "../types";

export const agentKeys = {
  all: () => ["agents"] as const,
  detail: (id: string) => ["agents", id] as const,
};

export const useAgents = () =>
  useQuery({ queryKey: agentKeys.all(), queryFn: agentsApi.list });

export const useAgent = (id: string) =>
  useQuery({
    queryKey: agentKeys.detail(id),
    queryFn: () => agentsApi.get(id),
    enabled: !!id,
  });

export const useCreateAgent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Agent>) => agentsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: agentKeys.all() }),
  });
};

export const useUpdateAgent = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Agent>) => agentsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: agentKeys.all() });
      qc.invalidateQueries({ queryKey: agentKeys.detail(id) });
    },
  });
};

export const useDeleteAgent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: agentsApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: agentKeys.all() }),
  });
};
