import { api } from "./axios";

export type McpAuthType = "none" | "basic" | "bearer" | "apiKey";
export type McpServerType = "internal" | "external";
export type ToolType = "http" | "mcp_internal" | "mcp_external" | "webhook";
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface McpConnectionInput {
  name: string;
  endpointUrl: string;
  authType?: McpAuthType;
  serverType?: McpServerType;
  headers?: Record<string, string>;
  status?: boolean;
}

export type McpTenantConnectionInput = Omit<McpConnectionInput, "serverType">;

export interface McpToolPreview {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpServerView {
  id: string;
  orgId: string;
  name: string;
  endpointUrl: string;
  authType: McpAuthType;
  serverType: McpServerType;
  status: boolean;
  lastSyncedAt: string | null;
}

export interface ToolView {
  id: string;
  orgId: string;
  name: string;
  description: string;
  type: ToolType;
  endpointUrl: string;
  httpMethod: HttpMethod;
  parametersSchema: Record<string, unknown> | null;
  mcpServerId: string | null;
  mcpToolName: string | null;
  isActive: boolean;
  createdAt: string;
  isEnabled?: boolean;
  descriptionOverride?: string | null;
  agentToolId?: string;
}

export interface McpPlatformToolView {
  id: string;
  mcpServerId: string;
  mcpServerName: string;
  name: string;
  description: string;
  type: "mcp_internal";
  mcpToolName: string;
  parametersSchema: Record<string, unknown> | null;
  isActive: boolean;
}

export interface McpSyncPreviewTool extends McpToolPreview {
  status: "new" | "current" | "updated";
  imported: boolean;
  selected: boolean;
}

export interface McpSyncPreview {
  tools: McpSyncPreviewTool[];
  removed: Array<{ name: string; imported: boolean; selected: boolean }>;
  hasChanges: boolean;
}

export interface McpSyncResult {
  added: string[];
  updated: string[];
  removed: string[];
  tools: ToolView[];
}

const pathId = (id: string) => encodeURIComponent(id);

export const mcpApi = {
  listServers: () =>
    api.get<McpServerView[]>(`/mcp`).then((r) => r.data),

  getServer: (mcpId: string) =>
    api.get<McpServerView>(`/mcp/${pathId(mcpId)}`).then((r) => r.data),

  listServerTools: (mcpId: string) =>
    api.get<ToolView[]>(`/mcp/${pathId(mcpId)}/tools`).then((r) => r.data),

  listPlatformTools: () =>
    api.get<McpPlatformToolView[]>(`/mcp/platform-tools`).then((r) => r.data),

  listAgentTools: (agentId: string) =>
    api.get<ToolView[]>(`/agents/${pathId(agentId)}/tools`).then((r) => r.data),

  testConnection: (data: McpTenantConnectionInput) =>
    api.post<McpToolPreview[]>(`/mcp/test-connection`, data).then((r) => r.data),

  createServer: (data: McpTenantConnectionInput) =>
    api.post<McpServerView>(`/mcp`, data).then((r) => r.data),

  syncServerCatalog: (mcpId: string, toolNames: string[]) =>
    api
      .post(`/mcp/${pathId(mcpId)}/sync`, { toolNames })
      .then(() => undefined),

  connectAgent: (
    agentId: string,
    data: McpConnectionInput & { toolNames: string[] },
  ) =>
    api
      .post<{ mcp: McpServerView; tools: ToolView[] }>(
        `/agents/${pathId(agentId)}/tools/mcp/connect`,
        data,
      )
      .then((r) => r.data),

  importTools: (agentId: string, mcpId: string, toolNames: string[]) =>
    api
      .post<ToolView[]>(
        `/agents/${pathId(agentId)}/tools/mcp/${pathId(mcpId)}/import`,
        { toolNames },
      )
      .then((r) => r.data),

  previewSync: (agentId: string, mcpId: string) =>
    api
      .post<McpSyncPreview>(
        `/agents/${pathId(agentId)}/tools/mcp/${pathId(mcpId)}/sync-preview`,
      )
      .then((r) => r.data),

  syncAgent: (
    agentId: string,
    mcpId: string,
    data?: { toolNames: string[] },
  ) =>
    api
      .post<McpSyncResult>(
        `/agents/${pathId(agentId)}/tools/mcp/${pathId(mcpId)}/sync`,
        data,
      )
      .then((r) => r.data),

  updateServer: (mcpId: string, data: Partial<McpConnectionInput>) =>
    api.patch<McpServerView>(`/mcp/${pathId(mcpId)}`, data).then((r) => r.data),

  deleteServer: (mcpId: string) => api.delete(`/mcp/${pathId(mcpId)}`),
};
