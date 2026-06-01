import { api } from "./axios";
import type { Document } from "../types";

export const documentsApi = {
  list: (agentId: string) =>
    api.get<Document[]>(`/agents/${agentId}/documents`).then((r) => r.data),

  getUploadUrl: (agentId: string, data: { fileName: string; fileType: string }) =>
    api.post<{ uploadUrl: string; documentId: string }>(
      `/agents/${agentId}/documents/upload-url`, data
    ).then((r) => r.data),

  confirmUpload: (agentId: string, data: {documentId: string; description: string}) =>
    api.post(`/agents/${agentId}/documents/${data.documentId}/confirm`, data),

  update: (agentId: string, documentId: string, data: { fileName?: string; description: string }) =>
    api.patch<Document>(
      `/agents/${agentId}/documents/${documentId}`, data
    ).then((r) => r.data),

  delete: (agentId: string, documentId: string) =>
    api.delete(`/agents/${agentId}/documents/${documentId}`),
};