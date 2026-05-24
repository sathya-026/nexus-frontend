// src/api/documents.ts
import { api } from "./axios";
import type { Document } from "../types";

export const documentsApi = {
  list: (agentId: string) =>
    api.get<Document[]>(`/agents/${agentId}/documents`).then((r) => r.data),

  getUploadUrl: (agentId: string, data: { fileName: string; fileType: string }) =>
    api.post<{ uploadUrl: string; documentId: string }>(
      `/agents/${agentId}/documents/upload-url`, data
    ).then((r) => r.data),

  confirmUpload: (agentId: string, documentId: string) =>
    api.post(`/agents/${agentId}/documents/${documentId}/confirm`),

  delete: (agentId: string, documentId: string) =>
    api.delete(`/agents/${agentId}/documents/${documentId}`),
};