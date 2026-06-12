// src/api/types.ts
// Centralized API request/response types

export interface EmbedCodeResponse {
  scriptTag: string;
  reactComponent: string;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  documentId: string;
}

export interface ChatHistoryResponse {
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
  }>;
  conversationId: string;
}

export interface SessionKeyResponse {
  token: string;
  expiresAt: string;
}

// Request types
export interface CreateAgentRequest {
  name: string;
  systemPrompt: string;
  llmProvider: string;
  llmModel: string;
  widgetConfig: {
    primaryColor: string;
    position: "bottom-right" | "bottom-left";
    welcomeMessage: string;
  };
  isActive?: boolean;
  allowedDomains?: string;
}

export interface UpdateAgentRequest extends Partial<CreateAgentRequest> {}

export interface CreateToolRequest {
  name: string;
  description: string;
  type: string;
  endpointUrl: string;
  httpMethod: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers: Record<string, string> | null;
  parametersSchema: Record<string, unknown>;
  isActive: boolean;
}

export interface UpdateToolRequest extends Partial<CreateToolRequest> {}

export interface CreateDocumentRequest {
  fileName: string;
  fileType: string;
}

export interface ConfirmUploadRequest {
  documentId: string;
  description: string;
}

export interface UpdateDocumentRequest {
  fileName?: string;
  description: string;
}

export interface ChatMessageRequest {
  agent_id: string;
  message: string;
  org_id: string;
  session_id: string;
}