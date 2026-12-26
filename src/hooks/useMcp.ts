import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mcpApi } from "../api/mcp";
import type {
  McpConnectionInput,
  McpPlatformToolView,
  McpServerType,
  McpServerView,
  ToolView,
} from "../api/mcp";

export const mcpKeys = {
  servers: ["mcp", "servers"] as const,
  serverTools: (mcpId: string) => ["mcp", "servers", mcpId, "tools"] as const,
  platformTools: ["mcp", "platform-tools"] as const,
  agentTools: (agentId: string) => ["mcp", "agents", agentId, "tools"] as const,
};

export interface SelectableMcpTool {
  key: string;
  mcpServerId: string;
  mcpServerName: string;
  name: string;
  mcpToolName: string;
  description: string;
  source: "platform" | "imported";
}

export interface McpToolImportSelection {
  mcpId: string;
  toolNames: string[];
}

export const useMcpServers = () =>
  useQuery({ queryKey: mcpKeys.servers, queryFn: mcpApi.listServers });

export const useAvailableMcpTools = (servers: McpServerView[]) => {
  const externalServers = servers.filter((server) => server.serverType === "external");
  return useQuery({
    queryKey: ["mcp", "selectable-tools", externalServers.map((server) => server.id)],
    queryFn: async (): Promise<SelectableMcpTool[]> => {
      const [platformTools, serverToolLists] = await Promise.all([
        mcpApi.listPlatformTools(),
        Promise.all(
          externalServers.map(async (server) => ({
            server,
            tools: await mcpApi.listServerTools(server.id),
          })),
        ),
      ]);

      const platform = platformTools
        .filter((tool) => tool.isActive)
        .map((tool) => ({
          key: `${tool.mcpServerId}:${tool.mcpToolName}`,
          mcpServerId: tool.mcpServerId,
          mcpServerName: tool.mcpServerName,
          name: tool.name,
          mcpToolName: tool.mcpToolName,
          description: tool.description,
          source: "platform" as const,
        }));
      const imported = serverToolLists.flatMap(({ server, tools }) =>
        tools
          .filter((tool) => tool.isActive && tool.type === "mcp_external")
          .map((tool) => {
            const toolName = tool.mcpToolName ?? tool.name;
            return {
              key: `${server.id}:${toolName}`,
              mcpServerId: server.id,
              mcpServerName: server.name,
              name: tool.name,
              mcpToolName: toolName,
              description: tool.description,
              source: "imported" as const,
            };
          }),
      );

      return [...platform, ...imported].sort((a, b) =>
        a.mcpServerName.localeCompare(b.mcpServerName) || a.name.localeCompare(b.name),
      );
    },
  });
};

export const useMcpServerTools = (mcpId: string, serverType: McpServerType) =>
  useQuery({
    queryKey: serverType === "internal" ? mcpKeys.platformTools : mcpKeys.serverTools(mcpId),
    queryFn: (): Promise<ToolView[] | McpPlatformToolView[]> =>
      serverType === "internal"
        ? mcpApi.listPlatformTools()
        : mcpApi.listServerTools(mcpId),
    select: (tools) =>
      serverType === "internal"
        ? tools.filter((tool): tool is McpPlatformToolView => tool.type === "mcp_internal" && tool.mcpServerId === mcpId)
        : tools,
    enabled: !!mcpId,
  });

export const useAgentMcpTools = (agentId: string) =>
  useQuery({
    queryKey: mcpKeys.agentTools(agentId),
    queryFn: () => mcpApi.listAgentTools(agentId),
    enabled: !!agentId,
  });

function useInvalidateMcp() {
  const queryClient = useQueryClient();
  return (agentId?: string, mcpId?: string, allAgents = false) => {
    void queryClient.invalidateQueries({ queryKey: mcpKeys.servers });
    if (agentId) {
      void queryClient.invalidateQueries({ queryKey: mcpKeys.agentTools(agentId) });
    }
    if (allAgents) {
      void queryClient.invalidateQueries({ queryKey: ["mcp", "agents"] });
    }
    if (mcpId) {
      void queryClient.invalidateQueries({ queryKey: mcpKeys.serverTools(mcpId) });
    }
  };
}

export function useTestMcpConnection() {
  return useMutation({ mutationFn: mcpApi.testConnection });
}

export function useCreateMcpServer() {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: mcpApi.createServer,
    onSuccess: (server) => invalidate(undefined, server.id),
  });
}

export function useSyncMcpCatalog() {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: ({ mcpId, toolNames }: { mcpId: string; toolNames: string[] }) =>
      mcpApi.syncServerCatalog(mcpId, toolNames),
    onSuccess: (_result, variables) => invalidate(undefined, variables.mcpId),
  });
}

export function useConnectMcp(agentId: string) {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: (data: McpConnectionInput & { toolNames: string[] }) =>
      mcpApi.connectAgent(agentId, data),
    onSuccess: (result) => invalidate(agentId, result.mcp.id),
  });
}

export function useImportMcpTools(agentId: string, mcpId: string) {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: (toolNames: string[]) => mcpApi.importTools(agentId, mcpId, toolNames),
    onSuccess: () => invalidate(agentId, mcpId),
  });
}

export function useImportMcpToolSelection(agentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (selections: McpToolImportSelection[]) => {
      const results: ToolView[][] = [];
      for (const selection of selections) {
        results.push(
          await mcpApi.importTools(agentId, selection.mcpId, selection.toolNames),
        );
      }
      return results;
    },
    onSettled: (_data, _error, selections) => {
      void queryClient.invalidateQueries({ queryKey: mcpKeys.agentTools(agentId) });
      selections?.forEach(({ mcpId }) => {
        void queryClient.invalidateQueries({ queryKey: mcpKeys.serverTools(mcpId) });
      });
    },
  });
}

export function usePreviewMcpSync(agentId: string, mcpId: string) {
  return useMutation({ mutationFn: () => mcpApi.previewSync(agentId, mcpId) });
}

export function useApplyMcpSync(agentId: string, mcpId: string) {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: (toolNames: string[]) =>
      mcpApi.syncAgent(agentId, mcpId, { toolNames }),
    onSuccess: () => invalidate(agentId, mcpId),
  });
}

export function useUpdateMcpServer(mcpId: string) {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: (data: Partial<McpConnectionInput>) => mcpApi.updateServer(mcpId, data),
    onSuccess: () => invalidate(undefined, mcpId),
  });
}

export function useDeleteMcpServer(mcpId: string) {
  const invalidate = useInvalidateMcp();
  return useMutation({
    mutationFn: () => mcpApi.deleteServer(mcpId),
    onSuccess: () => invalidate(undefined, mcpId, true),
  });
}
