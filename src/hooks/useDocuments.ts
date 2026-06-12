// src/hooks/useDocuments.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { documentsApi } from "../api/document";
import type { ConfirmUploadRequest, CreateDocumentRequest } from "../api/types";

export const docKeys = {
  list: (agentId: string) => ["documents", agentId] as const,
};

export function useDocuments(agentId: string) {
  return useQuery({
    queryKey: docKeys.list(agentId),
    queryFn: () => documentsApi.list(agentId),
    // Keep polling while any document is still processing
    refetchInterval: (query) => {
      const docs = query.state.data;
      const processing = docs?.some((d) => ["pending", "indexing"].includes(d.status));
      return processing ? 3000 : false;
    },
  });
}

export function useUploadDocument(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateDocumentRequest) => documentsApi.getUploadUrl(agentId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: docKeys.list(agentId) }),
  });
}

export function useConfirmUpload(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfirmUploadRequest) => documentsApi.confirmUpload(agentId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: docKeys.list(agentId) }),
  });
}

export function useDeleteDocument(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) => documentsApi.delete(agentId, documentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: docKeys.list(agentId) }),
  });
}

export function useUpdateDocument(agentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ documentId, data }: { documentId: string; data: { fileName?: string; description: string } }) => documentsApi.update(agentId, documentId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: docKeys.list(agentId) }),
  });
}