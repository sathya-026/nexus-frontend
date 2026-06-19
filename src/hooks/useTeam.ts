import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { teamApi, invitationsApi } from "../api/team";

export const teamKeys = {
  list: () => ["team"] as const,
};

// ─── Query ────────────────────────────────────────────────────────────────────

export const useTeam = () =>
  useQuery({ queryKey: teamKeys.list(), queryFn: teamApi.listMembers });

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useInviteMember() {
  return useMutation({
    mutationFn: ({
      email,
      role,
      agentIds,
    }: {
      email: string;
      role: "admin" | "member";
      agentIds?: string[] | null;
    }) => invitationsApi.send(email, role, agentIds),
    // No invalidation — invitees appear in the list only after they accept
  });
}

export function useChangeRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: "admin" | "member" }) =>
      teamApi.changeRole(userId, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: teamKeys.list() }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => teamApi.removeMember(userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: teamKeys.list() }),
  });
}

export function useUpdateAgentAccess() {
  return useMutation({
    mutationFn: ({
      userId,
      agentIds,
    }: {
      userId: string;
      agentIds: string[] | null;
    }) => teamApi.updateAgentAccess(userId, agentIds),
  });
}