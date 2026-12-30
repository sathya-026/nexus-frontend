import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useAgents } from "../hooks/useAgents";
import { useRole } from "../hooks/useRole";
import { useToast } from "../hooks/useToast";
import {
  useAgentMcpTools,
  useApplyMcpSync,
  useCreateMcpServer,
  useDeleteMcpServer,
  useAvailableMcpTools,
  useImportMcpToolSelection,
  useMcpServerTools,
  useMcpServers,
  usePreviewMcpSync,
  useSyncMcpCatalog,
  useTestMcpConnection,
  useUpdateMcpServer,
} from "../hooks/useMcp";
import type {
  McpConnectionInput,
  McpServerView,
  McpSyncPreview,
  McpToolPreview,
  McpTenantConnectionInput,
  ToolView,
} from "../api/mcp";
import type { SelectableMcpTool } from "../hooks/useMcp";
import { ConfirmDeleteModal } from "../components/ConfirmDeleteModal";
import { PageContainer } from "../components/layout/PageContainer";
import { McpServerListSkeleton, Skeleton, ToolListSkeleton } from "../components/ui/Skeleton";
import { Button } from "../components/ui/Button";

type HeaderEntry = { key: string; value: string };
type ConnectionDraft = {
  name: string;
  endpointUrl: string;
  authType: "none" | "basic" | "bearer" | "apiKey";
  status: boolean;
  headers: HeaderEntry[];
};

const fieldClass =
  "w-full bg-app border border-surface-border rounded-lg px-3 py-2 text-sm text-fg " +
  "placeholder-fg-subtle20 focus:outline-none focus:border-amber-400/40 focus:ring-1 focus:ring-amber-400/20";
const buttonClass =
  "px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    if (status === 401) return "Your session has expired. Sign in again to continue.";
    if (status === 403) return "Only an organization admin or owner can manage MCP connections.";
    if (Array.isArray(message)) return message.join(" ");
    if (typeof message === "string" && message.trim()) return message;
    if (!error.response) return "Could not reach the server. Check your connection and try again.";
  }
  return "The request failed. Review the connection details and try again.";
}

function HeaderRows({
  headers,
  onChange,
  disabled = false,
}: {
  headers: HeaderEntry[];
  onChange: (headers: HeaderEntry[]) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs text-fg-muted uppercase tracking-wide">Request headers</label>
        <Button variant="unstyled" size="none"
          type="button"
          disabled={disabled}
          onClick={() => onChange([...headers, { key: "", value: "" }])}
          className="text-xs text-accent-fg hover:underline"
        >
          + Add header
        </Button>
      </div>
      {!headers.length && <p className="text-xs text-fg-subtle mb-2">No custom headers.</p>}
      <div className="space-y-2">
        {headers.map((header, index) => (
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2" key={index}>
            <input
              aria-label={`Header ${index + 1} name`}
              disabled={disabled}
              value={header.key}
              onChange={(event) => {
                const next = [...headers];
                next[index] = { ...header, key: event.target.value };
                onChange(next);
              }}
              placeholder="Authorization"
              className={fieldClass}
            />
            <input
              aria-label={`Header ${index + 1} value`}
              disabled={disabled}
              type="password"
              autoComplete="new-password"
              value={header.value}
              onChange={(event) => {
                const next = [...headers];
                next[index] = { ...header, value: event.target.value };
                onChange(next);
              }}
              placeholder="Secret value"
              className={fieldClass}
            />
            <Button variant="unstyled" size="none"
              type="button"
              disabled={disabled}
              aria-label={`Remove header ${index + 1}`}
              onClick={() => onChange(headers.filter((_, itemIndex) => itemIndex !== index))}
              className="px-2 text-fg-muted hover:text-danger-fg"
            >
              <i className="ti ti-x" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function usableHeaders(rows: HeaderEntry[]): Record<string, string> {
  return Object.fromEntries(
    rows
      .filter(({ key, value }) =>
        key.trim() && value && key.trim().toLowerCase() !== "mcp_internal_secret",
      )
      .map(({ key, value }) => [key.trim(), value]),
  );
}

function ConnectionForm({
  editing,
  onCancel,
  onSaved,
}: {
  editing: McpServerView | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const test = useTestMcpConnection();
  const create = useCreateMcpServer();
  const syncCatalog = useSyncMcpCatalog();
  const update = useUpdateMcpServer(editing?.id ?? "");
  const [createdServer, setCreatedServer] = useState<McpServerView | null>(null);
  const [draft, setDraft] = useState<ConnectionDraft>(() => ({
    name: editing?.name ?? "",
    endpointUrl: editing?.endpointUrl ?? "",
    authType: editing?.authType ?? "none",
    status: editing?.status ?? true,
    headers: [],
  }));
  const [preview, setPreview] = useState<McpToolPreview[] | null>(null);
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [error, setError] = useState("");

  const updateDraft = (values: Partial<ConnectionDraft>) => {
    setDraft((current) => ({ ...current, ...values }));
    setPreview(null);
    setSelectedNames([]);
    setError("");
  };

  const connectionInput = (): McpTenantConnectionInput => ({
    name: draft.name.trim(),
    endpointUrl: draft.endpointUrl.trim(),
    authType: draft.authType,
    headers: usableHeaders(draft.headers),
  });

  const submitTest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (createdServer) return;
    setError("");
    try {
      const tools = await test.mutateAsync(connectionInput());
      setPreview(tools);
      setSelectedNames([]);
    } catch (requestError) {
      const message = errorText(requestError);
      setError(message);
      toast.error("Connection test failed", { description: message });
    }
  };

  const toggleTool = (name: string) => {
    setSelectedNames((selected) =>
      selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name],
    );
  };

  const save = async () => {
    setError("");
    let serverCreated = createdServer;
    try {
      if (editing) {
        const headers = usableHeaders(draft.headers);
        const data: Partial<McpConnectionInput> = {
          name: draft.name.trim(),
          endpointUrl: draft.endpointUrl.trim(),
          authType: draft.authType,
          status: draft.status,
          ...(Object.keys(headers).length ? { headers } : {}),
        };
        await update.mutateAsync(data);
        toast.success("MCP connection updated");
      } else {
        const isNewServer = !serverCreated;
        const server = serverCreated ?? await create.mutateAsync(connectionInput());
        if (isNewServer) {
          serverCreated = server;
          setCreatedServer(server);
          setDraft((current) => ({ ...current, headers: [] }));
        }
        if (selectedNames.length) {
          await syncCatalog.mutateAsync({ mcpId: server.id, toolNames: selectedNames });
          toast.success("Selected tools added to the organization catalog");
        } else if (isNewServer) {
          toast.success("MCP connection saved");
        }
      }
      onSaved();
    } catch (requestError) {
      const message = errorText(requestError);
      const description = !editing && serverCreated
        ? `The connection was saved, but catalog sync failed. Retry to add the selected tools. ${message}`
        : message;
      setError(description);
      toast.error(editing ? "Could not update MCP connection" : serverCreated ? "Catalog sync failed" : "Could not save MCP connection", {
        description: message,
      });
    }
  };

  const busy = test.isPending || create.isPending || syncCatalog.isPending || update.isPending;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcp-connection-title"
        className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl shadow-black/50 light:shadow-black/10"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-tint/[0.07] bg-surface-raised/95 px-6 py-5 backdrop-blur">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-accent-fg">
              <i className={`ti ${editing ? "ti-settings" : "ti-plug-connected"} text-lg`} aria-hidden="true" />
            </div>
            <div>
              <h2 id="mcp-connection-title" className="text-lg font-medium text-fg">
                {editing ? "Edit connection" : "Add an MCP connection"}
              </h2>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-fg-muted">
                {editing
                  ? "Update the endpoint or connection settings. Saved credentials are never returned."
                  : "Connect an external server to your organization. You can assign its tools to agents separately."}
              </p>
            </div>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            disabled={busy}
            aria-label={createdServer ? "Finish" : "Close connection dialog"}
            onClick={onCancel}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg-secondary disabled:opacity-40"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>

        <div className="space-y-5 p-6">
          <form onSubmit={submitTest} className="space-y-5">
            <div className="rounded-xl border border-tint/[0.07] bg-tint/[0.02] p-4 sm:p-5">
              <div className="mb-4">
                <h3 className="text-sm font-medium text-fg-secondary">Connection details</h3>
                <p className="mt-1 text-xs text-fg-muted">Enter the endpoint and how it should authenticate.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="mcp-name" className="mb-1.5 block text-xs font-medium text-fg-secondary">Connection name</label>
                  <input
                    id="mcp-name"
                    required
                    disabled={!!createdServer}
                    value={draft.name}
                    onChange={(event) => updateDraft({ name: event.target.value })}
                    placeholder="CRM MCP"
                    className={`${fieldClass} py-2.5`}
                  />
                </div>
                <div>
                  <label htmlFor="mcp-url" className="mb-1.5 block text-xs font-medium text-fg-secondary">Endpoint URL</label>
                  <input
                    id="mcp-url"
                    required
                    type="url"
                    disabled={!!createdServer}
                    value={draft.endpointUrl}
                    onChange={(event) => updateDraft({ endpointUrl: event.target.value })}
                    placeholder="https://mcp.example.com/mcp"
                    className={`${fieldClass} py-2.5`}
                  />
                </div>
                <div>
                  <label htmlFor="mcp-auth-type" className="mb-1.5 block text-xs font-medium text-fg-secondary">Authentication</label>
                  <select
                    id="mcp-auth-type"
                    disabled={!!createdServer}
                    value={draft.authType}
                    onChange={(event) => updateDraft({ authType: event.target.value as ConnectionDraft["authType"] })}
                    className={`${fieldClass} py-2.5`}
                  >
                    <option value="none">None</option>
                    <option value="basic">Basic</option>
                    <option value="bearer">Bearer</option>
                    <option value="apiKey">API key</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-tint/[0.07] bg-tint/[0.02] p-4 sm:p-5">
              <div className="mb-3">
                <h3 className="text-sm font-medium text-fg-secondary">Optional request headers</h3>
                <p className="mt-1 text-xs text-fg-muted">Values are masked and sent only with the connection request.</p>
              </div>
              <HeaderRows
                headers={draft.headers}
                onChange={(headers) => updateDraft({ headers })}
                disabled={!!createdServer}
              />
            </div>

            {editing && (
              <label className="flex items-center gap-2 text-sm text-fg-secondary">
                <input
                  type="checkbox"
                  disabled={!!createdServer}
                  checked={draft.status}
                  onChange={(event) => updateDraft({ status: event.target.checked })}
                />
                Connection enabled
              </label>
            )}

            {!editing && !createdServer && (
              <div className="flex flex-col-reverse gap-2 border-t border-tint/[0.07] pt-5 sm:flex-row sm:justify-end">
                <Button variant="unstyled" size="none"
                  type="button"
                  disabled={busy}
                  onClick={onCancel}
                  className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
                >
                  Cancel
                </Button>
                <Button variant="unstyled" size="none"
                  type="submit"
                  disabled={busy || !draft.name.trim() || !draft.endpointUrl.trim()}
                  className={`${buttonClass} flex items-center justify-center gap-2 bg-amber-400 text-on-accent hover:bg-amber-300`}
                >
                  {test.isPending ? (
                    <>
                      <i className="ti ti-loader-2 animate-spin" aria-hidden="true" />
                      Testing connection…
                    </>
                  ) : (
                    <>
                      <i className="ti ti-plug-connected" aria-hidden="true" />
                      Test connection
                    </>
                  )}
                </Button>
              </div>
            )}
          </form>

          {error && (
            <p role="alert" className="text-sm text-danger-fg bg-red-500/5 border border-red-500/15 rounded-lg p-3">
              {error}
            </p>
          )}

          {preview && !editing && (
            <div className="border-t border-surface-border pt-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm text-fg-secondary">Discovered tools ({preview.length})</h3>
                <span className="text-xs text-fg-subtle">Choose tools to add to the organization catalog (optional)</span>
              </div>
              {preview.length === 0 ? (
                <p className="text-sm text-fg-muted border border-dashed border-surface-border rounded-lg p-4">
                  The connection test found no tools.
                </p>
              ) : (
                <div className="space-y-2">
                  {preview.map((tool) => (
                    <label key={tool.name} className="block border border-surface-border rounded-lg p-3 cursor-pointer hover:bg-tint/[0.02]">
                      <span className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          disabled={syncCatalog.isPending}
                          checked={selectedNames.includes(tool.name)}
                          onChange={() => toggleTool(tool.name)}
                          className="mt-1"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-mono text-fg-secondary">{tool.name}</span>
                          <span className="block text-xs text-fg-muted mt-1">{tool.description || "No description provided."}</span>
                          {tool.inputSchema && (
                            <pre className="mt-2 overflow-auto text-[11px] text-fg-muted bg-tint/5 rounded p-2">
                              {JSON.stringify(tool.inputSchema, null, 2)}
                            </pre>
                          )}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {!editing && (
            <div className="flex flex-col-reverse gap-2 border-t border-tint/[0.07] pt-5 sm:flex-row sm:justify-end">
              <Button variant="unstyled" size="none"
                type="button"
                disabled={busy}
                onClick={onCancel}
                className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
              >
                Cancel
              </Button>
              <Button variant="unstyled" size="none"
                type="button"
                disabled={busy || !draft.name.trim() || !draft.endpointUrl.trim()}
                onClick={() => void save()}
                className={`${buttonClass} bg-gradient-to-r from-amber-400 to-orange-400 text-on-accent hover:shadow-lg hover:shadow-amber-400/20`}
              >
                {create.isPending
                  ? "Saving connection…"
                  : syncCatalog.isPending
                    ? "Adding tools to catalog…"
                    : createdServer
                      ? selectedNames.length ? "Retry catalog sync" : "Finish"
                      : preview && selectedNames.length
                        ? `Save connection and add ${selectedNames.length} to catalog`
                        : "Save connection"}
              </Button>
            </div>
          )}

          {editing && (
            <div className="flex flex-col-reverse gap-2 border-t border-tint/[0.07] pt-5 sm:flex-row sm:justify-end">
              <Button variant="unstyled" size="none"
                type="button"
                disabled={busy}
                onClick={onCancel}
                className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
              >
                Cancel
              </Button>
              <Button variant="unstyled" size="none"
                type="button"
                disabled={busy || !draft.name.trim() || !draft.endpointUrl.trim()}
                onClick={() => void save()}
                className={`${buttonClass} bg-gradient-to-r from-amber-400 to-orange-400 text-on-accent hover:shadow-lg hover:shadow-amber-400/20`}
              >
                {update.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function McpToolSelectionModal({
  agentId,
  agentName,
  servers,
  assignedTools,
  onClose,
}: {
  agentId: string;
  agentName: string;
  servers: McpServerView[];
  assignedTools: ToolView[];
  onClose: () => void;
}) {
  const toast = useToast();
  const { data: tools = [], isLoading, error: loadError, refetch } = useAvailableMcpTools(servers);
  const importMutation = useImportMcpToolSelection(agentId);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const pageSize = 8;

  const assignedKeys = new Set(
    assignedTools
      .filter((tool) => tool.mcpServerId)
      .map((tool) => `${tool.mcpServerId}:${tool.mcpToolName ?? tool.name}`),
  );
  const normalizedSearch = search.trim().toLowerCase();
  const filteredTools = tools.filter((tool) =>
    !normalizedSearch ||
    tool.name.toLowerCase().includes(normalizedSearch) ||
    tool.mcpServerName.toLowerCase().includes(normalizedSearch) ||
    tool.description.toLowerCase().includes(normalizedSearch),
  );
  const pageCount = Math.ceil(filteredTools.length / pageSize);
  const visibleTools = filteredTools.slice(page * pageSize, (page + 1) * pageSize);
  const selectedTools = tools.filter((tool) => selectedKeys.includes(tool.key));
  const groups = new Map<string, { serverName: string; source: string; tools: SelectableMcpTool[] }>();
  for (const tool of visibleTools) {
    const group = groups.get(tool.mcpServerId) ?? {
      serverName: tool.mcpServerName,
      source: tool.source,
      tools: [],
    };
    group.tools.push(tool);
    groups.set(tool.mcpServerId, group);
  }
  const busy = importMutation.isPending;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose]);

  const toggleTool = (tool: SelectableMcpTool) => {
    setSelectedKeys((selected) =>
      selected.includes(tool.key)
        ? selected.filter((key) => key !== tool.key)
        : [...selected, tool.key],
    );
  };

  const importSelected = async () => {
    const grouped = new Map<string, string[]>();
    for (const tool of selectedTools) {
      const names = grouped.get(tool.mcpServerId) ?? [];
      names.push(tool.mcpToolName);
      grouped.set(tool.mcpServerId, names);
    }

    setError("");
    try {
      await importMutation.mutateAsync(
        [...grouped].map(([mcpId, toolNames]) => ({ mcpId, toolNames })),
      );
      toast.success("Tools assigned to agent", {
        description: `${selectedTools.length} tool${selectedTools.length === 1 ? "" : "s"} added to ${agentName}.`,
      });
      onClose();
    } catch (importError) {
      const message = `Could not import all selected tools. Some earlier imports may have succeeded; refresh assignments and retry. ${errorText(importError)}`;
      setError(message);
      toast.error("Tool import failed", { description: message });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcp-tool-selection-title"
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-tint/[0.07] px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-accent-fg">
              <i className="ti ti-tool text-lg" aria-hidden="true" />
            </span>
            <div>
              <h2 id="mcp-tool-selection-title" className="text-lg font-medium text-fg">Choose tools for {agentName}</h2>
              <p className="mt-1 text-xs text-fg-muted">
                Pick from platform tools and tools already imported into your organization.
              </p>
            </div>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            disabled={busy}
            aria-label="Close tool selection"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg-secondary disabled:opacity-40"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>

        <div className="border-b border-tint/[0.06] px-6 py-4">
          <label htmlFor="mcp-tool-search" className="mb-1.5 block text-xs font-medium text-fg-muted">
            Search tools or servers
          </label>
          <div className="relative">
            <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
            <input
              id="mcp-tool-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search by tool name, server, or description"
              className={`${fieldClass} pl-9`}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-500/15 bg-red-500/5 p-3 text-sm text-danger-fg">
              {error}
            </p>
          )}
          {isLoading ? (
            <ToolListSkeleton rows={5} />
          ) : loadError ? (
            <div role="alert" className="py-10 text-center">
              <p className="text-sm text-danger-fg">Could not load tools for selection.</p>
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => void refetch()}
                className="mt-3 text-xs text-accent-fg hover:underline"
              >
                Try again
              </Button>
            </div>
          ) : filteredTools.length === 0 ? (
            <div className="rounded-xl border border-dashed border-tint/10 px-6 py-12 text-center">
              <i className="ti ti-tool text-2xl text-fg-subtle" aria-hidden="true" />
              <p className="mt-3 text-sm text-fg-muted">
                {tools.length ? "No tools match your search." : "No available MCP tools yet."}
              </p>
              {!tools.length && (
                <p className="mt-1 text-xs text-fg-subtle">
                  Sync external MCP tools to the organization catalog, or check back for platform tools.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-xs text-fg-muted">
                {assignedKeys.size} already assigned · {selectedTools.length} selected to add
              </p>
              {[...groups].map(([serverId, group]) => (
                <section key={serverId}>
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="text-xs font-medium text-fg-secondary">{group.serverName}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${group.source === "platform"
                        ? "bg-violet-400/10 text-violet-200/75 light:text-violet-700"
                        : "bg-sky-400/10 text-sky-200/75 light:text-sky-700"
                      }`}>
                      {group.source === "platform" ? "Platform" : "Imported MCP"}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.tools.map((tool) => {
                      const alreadyAssigned = assignedKeys.has(tool.key);
                      const checked = alreadyAssigned || selectedKeys.includes(tool.key);
                      return (
                        <label
                          key={tool.key}
                          className={`flex items-start gap-3 rounded-lg border p-3 ${alreadyAssigned
                              ? "border-emerald-500/10 bg-emerald-500/[0.025]"
                              : checked
                                ? "border-amber-400/25 bg-amber-400/[0.04]"
                                : "border-tint/[0.07] hover:bg-tint/[0.02]"
                            } ${alreadyAssigned ? "cursor-default" : "cursor-pointer"}`}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Add ${tool.name}`}
                            checked={checked}
                            disabled={alreadyAssigned || busy}
                            onChange={() => toggleTool(tool)}
                            className="mt-1"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-mono text-fg-secondary">{tool.name}</span>
                              {alreadyAssigned && (
                                <span className="text-[10px] text-success-fg">Already assigned</span>
                              )}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-fg-muted">
                              {tool.description || "No description provided."}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {pageCount > 1 && (
          <nav aria-label="Tool selection pages" className="flex items-center justify-between border-t border-tint/[0.06] px-6 py-3">
            <Button variant="unstyled" size="none"
              type="button"
              disabled={page === 0 || busy}
              onClick={() => setPage((current) => current - 1)}
              className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
            >
              Previous
            </Button>
            <span className="text-xs text-fg-muted">Page {page + 1} of {pageCount}</span>
            <Button variant="unstyled" size="none"
              type="button"
              disabled={page + 1 >= pageCount || busy}
              onClick={() => setPage((current) => current + 1)}
              className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
            >
              Next
            </Button>
          </nav>
        )}

        <footer className="flex flex-col-reverse gap-2 border-t border-tint/[0.07] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-fg-muted">
            {selectedTools.length} selected · existing assignments stay unchanged
          </span>
          <div className="flex justify-end gap-2">
            <Button variant="unstyled" size="none"
              type="button"
              disabled={busy}
              onClick={onClose}
              className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
            >
              Cancel
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              disabled={busy || selectedTools.length === 0}
              onClick={() => void importSelected()}
              className={`${buttonClass} flex items-center gap-2 bg-amber-400 text-on-accent hover:bg-amber-300`}
            >
              {busy ? "Importing…" : `Import ${selectedTools.length || ""} selected`}
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function SyncConfirm({
  preview,
  selectedNames,
  busy,
  onCancel,
  onConfirm,
}: {
  preview: McpSyncPreview;
  selectedNames: string[];
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="sync-confirm-title" className="w-full max-w-md rounded-xl border border-surface-border bg-surface p-6">
        <h2 id="sync-confirm-title" className="text-fg font-medium">Apply MCP sync?</h2>
        <p className="text-sm text-fg-muted mt-2">
          This will make the selected tools the complete set assigned to this agent for this server.
          {preview.removed.length > 0 && ` ${preview.removed.length} removed server tool(s) will no longer be available.`}
        </p>
        <p className="text-xs text-fg-muted mt-3">
          {selectedNames.length} tool(s) will remain selected. Choosing none clears this server’s assignments.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="unstyled" size="none" type="button" disabled={busy} onClick={onCancel} className={`${buttonClass} text-fg-secondary hover:bg-tint/5`}>
            Cancel
          </Button>
          <Button variant="unstyled" size="none" type="button" disabled={busy} onClick={onConfirm} className={`${buttonClass} bg-amber-500 text-on-accent hover:bg-amber-400`}>
            {busy ? "Applying…" : "Confirm sync"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ServerCard({
  server,
  agentId,
  canManage,
  assignedTools,
  onEdit,
  onDelete,
}: {
  server: McpServerView;
  agentId: string;
  canManage: boolean;
  assignedTools: ToolView[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  const { data: catalog = [], isLoading, error: catalogError } = useMcpServerTools(server.id, server.serverType);
  const catalogSyncMutation = useSyncMcpCatalog();
  const previewMutation = usePreviewMcpSync(agentId, server.id);
  const syncMutation = useApplyMcpSync(agentId, server.id);
  const [catalogSelection, setCatalogSelection] = useState<string[] | null>(null);
  const [syncPreview, setSyncPreview] = useState<McpSyncPreview | null>(null);
  const [selectedSyncNames, setSelectedSyncNames] = useState<string[]>([]);
  const [confirmSync, setConfirmSync] = useState(false);

  const assignedNames = assignedTools
    .filter((tool) => tool.mcpServerId === server.id)
    .map((tool) => tool.mcpToolName ?? tool.name);

  const selectedCatalogNames = catalogSelection ?? catalog.map((tool) => tool.name);

  const toggleName = (name: string, values: string[], setValues: (next: string[]) => void) => {
    setValues(values.includes(name) ? values.filter((item) => item !== name) : [...values, name]);
  };

  const syncCatalog = async () => {
    try {
      await catalogSyncMutation.mutateAsync({ mcpId: server.id, toolNames: selectedCatalogNames });
      setCatalogSelection(null);
      toast.success("Organization tool catalog synced");
    } catch (error) {
      toast.error("Could not sync organization tool catalog", { description: errorText(error) });
    }
  };

  const loadSyncPreview = async () => {
    try {
      const result = await previewMutation.mutateAsync();
      setSyncPreview(result);
      setSelectedSyncNames(
        result.tools
          .filter((tool) => tool.selected && tool.status !== "new")
          .map((tool) => tool.name),
      );
    } catch (error) {
      toast.error("Could not preview sync", { description: errorText(error) });
    }
  };

  const applySync = async () => {
    try {
      const result = await syncMutation.mutateAsync(selectedSyncNames);
      toast.success("MCP sync applied", {
        description: `${result.added.length} added, ${result.updated.length} updated, ${result.removed.length} removed.`,
      });
      setConfirmSync(false);
      setSyncPreview(null);
    } catch (error) {
      toast.error("Could not apply MCP sync", { description: errorText(error) });
    }
  };

  return (
    <article className="bg-surface-raised border border-surface-border rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-fg-secondary text-sm font-medium">{server.name}</h3>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${server.status ? "bg-emerald-500/10 text-success-fg" : "bg-tint/5 text-fg-muted"}`}>
              {server.status ? "Enabled" : "Disabled"}
            </span>
          </div>
          {server.serverType === "external" && (
            <p className="text-fg-subtle text-xs mt-1 break-all">{server.endpointUrl}</p>
          )}
          <p className="text-fg-subtle text-[11px] mt-1">
            Auth: {server.authType} · Last synced: {server.lastSyncedAt ? new Date(server.lastSyncedAt).toLocaleString() : "Never"}
          </p>
        </div>
        {canManage && server.serverType === "external" && (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" type="button" onClick={onEdit} >
              Edit
            </Button>
            <Button variant="unstyled" size="sm" type="button" onClick={onDelete} className="text-danger-fg hover:bg-danger-fg/10 rounded-lg">
              Delete
            </Button>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-surface-border pt-4">
        <h4 className="text-xs text-fg-muted uppercase tracking-wide mb-3">
          {server.serverType === "internal" ? "Available platform tools" : "Active imported tools"}
        </h4>
        {isLoading ? (
          <div className="space-y-2" role="status" aria-label="Loading server tools">
            {[0, 1].map((row) => (
              <div key={row} className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-1/3" />
                {agentId && <Skeleton className="h-3 w-24" />}
              </div>
            ))}
          </div>
        ) : catalogError ? (
          <p role="alert" className="text-xs text-danger-fg">Could not load tools for this MCP server.</p>
        ) : catalog.length === 0 ? (
          <p className="text-xs text-fg-subtle">No active imported tools from this server.</p>
        ) : (
          <div className="space-y-2">
            {catalog.map((tool) => {
              const isAssigned = assignedNames.includes(tool.mcpToolName ?? tool.name);
              return (
                <div key={tool.id} className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-fg-secondary">{tool.name}</span>
                  {agentId && (
                    <span className={isAssigned ? "text-success-fg/70" : "text-fg-subtle"}>
                      {isAssigned ? "Assigned to agent" : "Not assigned"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {canManage && server.serverType === "external" && catalog.length > 0 && (
        <div className="mt-4 border-t border-surface-border pt-4 space-y-3">
          <h4 className="text-xs text-fg-muted uppercase tracking-wide">Organization catalog sync</h4>
          <p className="text-xs text-fg-subtle">Refresh selected tool definitions without assigning them to an agent.</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {catalog.map((tool) => (
              <label key={tool.id} className="flex items-center gap-2 text-xs text-fg-secondary cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={`Sync ${tool.name} to organization catalog`}
                  checked={selectedCatalogNames.includes(tool.name)}
                  disabled={catalogSyncMutation.isPending}
                  onChange={() => toggleName(tool.name, selectedCatalogNames, setCatalogSelection)}
                />
                <span className="font-mono">{tool.name}</span>
              </label>
            ))}
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            disabled={!selectedCatalogNames.length || catalogSyncMutation.isPending}
            onClick={() => void syncCatalog()}
            className={`${buttonClass} border border-tint/10 text-fg-secondary hover:bg-tint/5`}
          >
            {catalogSyncMutation.isPending ? "Syncing catalog…" : "Sync selected catalog tools"}
          </Button>
        </div>
      )}

      {agentId && canManage && server.serverType === "external" && (
        <div className="mt-4 border-t border-surface-border pt-4">
          <Button variant="unstyled" size="none"
            type="button"
            disabled={previewMutation.isPending}
            onClick={() => void loadSyncPreview()}
            className={`${buttonClass} border border-amber-500/20 text-accent-fg hover:bg-amber-500/5`}
          >
            {previewMutation.isPending ? "Checking…" : "Preview sync"}
          </Button>
        </div>
      )}
      {agentId && !canManage && (
        <p className="mt-4 text-xs text-fg-subtle">Only organization admins and owners can change MCP assignments.</p>
      )}

      {server.serverType === "external" && syncPreview && (
        <div className="mt-4 border-t border-amber-500/15 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs uppercase tracking-wide text-accent-fg">Sync preview</h4>
            <Button variant="unstyled" size="none" type="button" onClick={() => setSyncPreview(null)} className="text-xs text-fg-muted hover:text-fg-secondary">Close preview</Button>
          </div>
          {!syncPreview.hasChanges && <p className="text-xs text-fg-muted">No server changes detected.</p>}
          <div className="space-y-2">
            {syncPreview.tools.map((tool) => (
              <label key={tool.name} className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  aria-label={`Select ${tool.name} for sync`}
                  checked={selectedSyncNames.includes(tool.name)}
                  onChange={() => toggleName(tool.name, selectedSyncNames, setSelectedSyncNames)}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className={`font-mono ${tool.status === "new" ? "text-sky-300 light:text-sky-700" : tool.status === "updated" ? "text-accent-fg" : "text-fg-secondary"}`}>
                    {tool.name}
                  </span>
                  <span className="ml-2 text-fg-muted">
                    {tool.status === "new" ? "New — not selected" : tool.status === "updated" ? "Changed" : "Current"}
                    {tool.imported ? " · in catalog" : " · not imported"}
                  </span>
                  {tool.description && <span className="block text-fg-muted mt-1">{tool.description}</span>}
                </span>
              </label>
            ))}
          </div>
          {syncPreview.removed.length > 0 && (
            <div className="rounded-lg border border-red-500/15 bg-red-500/[0.03] p-3">
              <p className="text-xs text-danger-fg mb-2">Removed from server</p>
              <ul className="space-y-1">
                {syncPreview.removed.map((tool) => (
                  <li key={tool.name} className="text-xs text-fg-muted">
                    <span className="font-mono">{tool.name}</span>
                    <span className="ml-2">{tool.imported ? "Imported" : "Not imported"}{tool.selected ? " · currently assigned" : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Button variant="unstyled" size="none"
            type="button"
            onClick={() => setConfirmSync(true)}
            className={`${buttonClass} bg-amber-500 hover:bg-amber-400 text-on-accent`}
          >
            Apply selected set…
          </Button>
          <p className="text-[11px] text-fg-subtle">Preview does not change the catalog or agent assignments.</p>
        </div>
      )}

      {confirmSync && syncPreview && (
        <SyncConfirm
          preview={syncPreview}
          selectedNames={selectedSyncNames}
          busy={syncMutation.isPending}
          onCancel={() => setConfirmSync(false)}
          onConfirm={() => void applySync()}
        />
      )}
    </article>
  );
}

export function Mcp() {
  const { data: servers = [], isLoading, error } = useMcpServers();
  const { data: agents = [], isLoading: agentsLoading, error: agentsError } = useAgents();
  const { canManageTools } = useRole();
  const toast = useToast();
  const [agentId, setAgentId] = useState("");
  const [toolSelectionOpen, setToolSelectionOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<McpServerView | null>(null);
  const [deleting, setDeleting] = useState<McpServerView | null>(null);
  const { data: agentTools = [], isLoading: agentToolsLoading, error: agentToolsError } = useAgentMcpTools(agentId);
  const deleteMutation = useDeleteMcpServer(deleting?.id ?? "");

  const internalServers = servers.filter((server) => server.serverType === "internal");
  const externalServers = servers.filter((server) => server.serverType === "external");
  const selectedAgent = agents.find((agent) => agent.id === agentId);
  const assignedMcpToolCount = agentTools.filter((tool) => tool.mcpServerId).length;
  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const deleteServer = async () => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync();
      toast.success("MCP connection deleted");
      setDeleting(null);
    } catch (deleteError) {
      toast.error("Could not delete MCP connection", { description: errorText(deleteError) });
      throw deleteError;
    }
  };

  return (
    <PageContainer>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-fg font-medium text-xl">MCP tools</h1>
          <p className="text-fg-muted text-sm mt-1">Manage MCP connections and the tools assigned to your agents.</p>
        </div>
        {canManageTools && !creating && !editing && (
          <Button
            variant="primary"
            onClick={() => setCreating(true)}
          >
            <i className="ti ti-plus" aria-hidden="true" />
            Add Connection
          </Button>
        )}
      </div>

      {!canManageTools && (
        <p className="mb-6 rounded-lg border border-amber-500/15 bg-amber-500/[0.04] p-3 text-sm text-accent-fg">
          You can view MCP connections, but only organization admins and owners can test, import, edit, or delete them.
        </p>
      )}

      <section className="mb-6 rounded-xl border border-surface-border bg-surface-raised p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="mcp-agent" className="mb-2 block text-xs uppercase tracking-wide text-fg-muted">
              Agent for tool assignments
            </label>
            {agentsLoading ? (
              <div role="status" aria-label="Loading agents">
                <Skeleton className="h-10 w-full max-w-md rounded-lg" />
              </div>
            ) : agentsError ? (
              <p role="alert" className="text-sm text-danger-fg">Could not load agents. Refresh and try again.</p>
            ) : agents.length === 0 ? (
              <p className="text-sm text-fg-muted">Connections and catalog tools can be managed without an agent. Create an agent when you are ready to assign tools.</p>
            ) : (
              <select
                id="mcp-agent"
                value={agentId}
                onChange={(event) => setAgentId(event.target.value)}
                className={`${fieldClass} w-full max-w-md`}
              >
                <option value="">Select an agent…</option>
                {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
              </select>
            )}
          </div>
          {canManageTools && (
            <Button variant="unstyled" size="none"
              type="button"
              disabled={!agentId || isLoading || agentToolsLoading || !!agentsError || !!error}
              onClick={() => setToolSelectionOpen(true)}
              className={`${buttonClass} flex shrink-0 items-center justify-center gap-2 bg-amber-400 text-on-accent hover:bg-amber-300`}
            >
              <i className="ti ti-list-check" aria-hidden="true" />
              Choose tools
              {agentId && (
                <span>
                  {" · "}
                  {agentToolsLoading
                    ? <Skeleton className="inline-block h-3 w-5 rounded-sm bg-on-accent/20 align-middle" />
                    : assignedMcpToolCount}
                  {" "}assigned
                </span>
              )}
            </Button>
          )}
        </div>
      </section>

      {creating && !editing && (
        <ConnectionForm
          key="new-mcp"
          editing={null}
          onCancel={closeForm}
          onSaved={closeForm}
        />
      )}
      {editing && (
        <ConnectionForm
          key={editing.id}
          editing={editing}
          onCancel={closeForm}
          onSaved={closeForm}
        />
      )}

      {agentId && agentToolsError && (
        <p role="alert" className="mb-4 text-sm text-danger-fg">Could not load the selected agent’s tool assignments.</p>
      )}
      {toolSelectionOpen && selectedAgent && (
        <McpToolSelectionModal
          key={agentId}
          agentId={agentId}
          agentName={selectedAgent.name}
          servers={servers}
          assignedTools={agentTools}
          onClose={() => setToolSelectionOpen(false)}
        />
      )}

      {isLoading ? (
        <McpServerListSkeleton role="status" aria-label="Loading MCP servers" />
      ) : error ? (
        <p role="alert" className="text-sm text-danger-fg">Could not load MCP servers. Check your session and try again.</p>
      ) : servers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-surface-border p-10 text-center">
          <i className="ti ti-plug text-2xl text-fg-subtle" aria-hidden="true" />
          <h2 className="text-fg-secondary text-sm font-medium mt-3">No MCP servers connected</h2>
          <p className="text-fg-subtle text-xs mt-1">Add a connection to discover and assign MCP tools.</p>
          {!internalServers.length && (
            <p className="text-fg-subtle text-xs mt-3">No platform tools are configured for this organization yet.</p>
          )}
          {canManageTools && !creating && (
            <Button variant="unstyled" size="none" type="button" onClick={() => setCreating(true)} className={`${buttonClass} mt-5 bg-amber-500 text-on-accent hover:bg-amber-400`}>
              Set up an MCP connection
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <section>
            <div className="mb-3">
              <h2 className="text-fg-secondary font-medium">Platform tools</h2>
              <p className="text-fg-subtle text-xs mt-1">Internal MCP server records managed for this organization.</p>
            </div>
            {internalServers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-surface-border p-5 text-sm text-fg-muted">
                No platform MCP servers are configured. Contact your organization owner to set one up.
              </div>
            ) : (
              <div className="space-y-3">
                {internalServers.map((server) => (
                  <ServerCard
                    key={server.id}
                    server={server}
                    agentId={agentId}
                    canManage={canManageTools}
                    assignedTools={agentTools}
                    onEdit={() => { setCreating(false); setEditing(server); }}
                    onDelete={() => setDeleting(server)}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3">
              <h2 className="text-fg-secondary font-medium">Imported MCP tools</h2>
              <p className="text-fg-subtle text-xs mt-1">External MCP server connections and their imported tools.</p>
            </div>
            {externalServers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-surface-border p-5 text-sm text-fg-muted">
                No external MCP connections yet.
              </div>
            ) : (
              <div className="space-y-3">
                {externalServers.map((server) => (
                  <ServerCard
                    key={server.id}
                    server={server}
                    agentId={agentId}
                    canManage={canManageTools}
                    assignedTools={agentTools}
                    onEdit={() => { setCreating(false); setEditing(server); }}
                    onDelete={() => setDeleting(server)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {deleting && (
        <ConfirmDeleteModal
          itemName={deleting.name}
          itemLabel="MCP connection"
          warning="This removes the saved server connection and its organization catalog tools. Agent assignments may also be affected."
          onConfirm={deleteServer}
          onClose={() => setDeleting(null)}
        />
      )}
    </PageContainer>
  );
}
