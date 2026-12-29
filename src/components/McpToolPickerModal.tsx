import { Button } from "./ui/Button";
import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useToast } from "../hooks/useToast";
import {
  useAvailableMcpTools,
  useImportMcpToolSelection,
  type SelectableMcpTool,
} from "../hooks/useMcp";
import type { McpServerView, ToolView } from "../api/mcp";

const buttonClass =
  "px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const fieldClass =
  "w-full bg-app border border-surface-border rounded-lg px-3 py-2 text-sm text-fg " +
  "placeholder-fg-subtle focus:outline-none focus:border-amber-400/40 focus:ring-1 focus:ring-amber-400/20";

function getErrorMessage(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session expired. Sign in again and retry.";
    if (error.response?.status === 403) return "Only organization admins and owners can assign MCP tools.";
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
    if (Array.isArray(message)) return message.join(" ");
    if (!error.response) return "Could not reach the server. Check your connection and retry.";
  }
  return "Could not assign the selected MCP tools. Refresh the agent tools and retry.";
}

export function McpToolPickerModal({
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
  const [activeTab, setActiveTab] = useState<"platform" | "imported">("platform");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const pageSize = 8;

  const assignedKeys = new Set(
    assignedTools
      .filter((tool) => tool.mcpServerId)
      .map((tool) => `${tool.mcpServerId}:${tool.mcpToolName ?? tool.name}`),
  );
  const platformTools = tools.filter((tool) => tool.source === "platform");
  const importedTools = tools.filter((tool) => tool.source === "imported");
  const tabTools = activeTab === "platform" ? platformTools : importedTools;
  const normalizedSearch = search.trim().toLowerCase();
  const filteredTools = tabTools
    .filter((tool) =>
      !normalizedSearch ||
      tool.name.toLowerCase().includes(normalizedSearch) ||
      tool.mcpServerName.toLowerCase().includes(normalizedSearch) ||
      tool.description.toLowerCase().includes(normalizedSearch),
    )
    .sort((a, b) =>
      a.source === b.source
        ? a.mcpServerName.localeCompare(b.mcpServerName) || a.name.localeCompare(b.name)
        : a.source === "platform" ? -1 : 1,
    );
  const pageCount = Math.ceil(filteredTools.length / pageSize);
  const visibleTools = filteredTools.slice(page * pageSize, (page + 1) * pageSize);
  const selectedTools = tools.filter((tool) => selectedKeys.includes(tool.key));
  const busy = importMutation.isPending;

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
      toast.success("MCP tools added to agent", {
        description: `${selectedTools.length} tool${selectedTools.length === 1 ? "" : "s"} added to ${agentName}.`,
      });
      onClose();
    } catch (importError) {
      const message = getErrorMessage(importError);
      setError(message);
      toast.error("Could not add MCP tools", { description: message });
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
        aria-labelledby="agent-mcp-picker-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-tint/[0.07] px-6 py-5">
          <div>
            <h2 id="agent-mcp-picker-title" className="text-lg font-medium text-fg">
              Add MCP tools to {agentName}
            </h2>
            <p className="mt-1 text-xs text-fg-muted">
              Platform tools and tools imported from your MCP connections are available here.
            </p>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            disabled={busy}
            aria-label="Close MCP tool picker"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg disabled:opacity-40"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>

        <div role="tablist" aria-label="MCP tool sources" className="flex border-b border-tint/[0.06] px-6">
          <Button variant="unstyled" size="none"
            type="button"
            role="tab"
            id="platform-tools-tab"
            aria-selected={activeTab === "platform"}
            aria-controls="mcp-tool-list"
            onClick={() => {
              setActiveTab("platform");
              setPage(0);
            }}
            className={`border-b-2 px-4 py-3 text-sm transition-colors ${
              activeTab === "platform"
                ? "border-amber-400 text-accent-fg"
                : "border-transparent text-fg-muted hover:text-fg-secondary"
            }`}
          >
            Platform tools <span className="ml-1 text-xs opacity-60">{platformTools.length}</span>
          </Button>
          <Button variant="unstyled" size="none"
            type="button"
            role="tab"
            id="imported-tools-tab"
            aria-selected={activeTab === "imported"}
            aria-controls="mcp-tool-list"
            onClick={() => {
              setActiveTab("imported");
              setPage(0);
            }}
            className={`border-b-2 px-4 py-3 text-sm transition-colors ${
              activeTab === "imported"
                ? "border-amber-400 text-accent-fg"
                : "border-transparent text-fg-muted hover:text-fg-secondary"
            }`}
          >
            Imported MCP tools <span className="ml-1 text-xs opacity-60">{importedTools.length}</span>
          </Button>
        </div>

        <div className="border-b border-tint/[0.06] px-6 py-4">
          <label htmlFor="agent-mcp-tool-search" className="mb-1.5 block text-xs font-medium text-fg-muted">
            Find a tool
          </label>
          <div className="relative">
            <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
            <input
              id="agent-mcp-tool-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search tool, MCP connection, or description"
              className={`${fieldClass} pl-9`}
            />
          </div>
        </div>

        <div
          id="mcp-tool-list"
          role="tabpanel"
          aria-labelledby={activeTab === "platform" ? "platform-tools-tab" : "imported-tools-tab"}
          className="min-h-0 flex-1 overflow-y-auto p-6"
        >
          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-500/15 bg-red-500/5 p-3 text-sm text-danger-fg">
              {error}
            </p>
          )}
          {isLoading ? (
            <p className="py-12 text-center text-sm text-fg-muted">Loading platform and imported MCP tools…</p>
          ) : loadError ? (
            <div role="alert" className="py-10 text-center">
              <p className="text-sm text-danger-fg">Could not load MCP tools.</p>
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => void refetch()}
                className="mt-3 text-xs text-accent-fg hover:text-accent-fg"
              >
                Try again
              </Button>
            </div>
          ) : filteredTools.length === 0 ? (
            <div className="rounded-xl border border-dashed border-tint/10 px-6 py-12 text-center">
              <i className="ti ti-tool text-2xl text-fg-subtle" aria-hidden="true" />
              <p className="mt-3 text-sm text-fg-muted">
                {tabTools.length
                  ? "No tools match your search."
                  : activeTab === "platform"
                    ? "No platform tools are available."
                    : "No tools have been imported from MCP connections yet."}
              </p>
              {!tabTools.length && activeTab === "imported" && (
                <p className="mt-1 text-xs text-fg-subtle">
                  Import tools from an MCP connection first. Platform tools are available in the other tab.
                </p>
              )}
              {!tabTools.length && activeTab === "platform" && (
                <p className="mt-1 text-xs text-fg-subtle">
                  Platform tools will appear here when they are configured for your organization.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {[...groups].map(([serverId, group]) => (
                <section key={serverId}>
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="text-xs font-medium text-fg-secondary">{group.serverName}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${
                      group.source === "platform"
                        ? "bg-violet-400/10 text-violet-200/75 light:text-violet-700"
                        : "bg-sky-400/10 text-sky-200/75 light:text-sky-700"
                    }`}>
                      {group.source === "platform" ? "Platform tools" : "Imported MCP"}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.tools.map((tool) => {
                      const alreadyAssigned = assignedKeys.has(tool.key);
                      const checked = alreadyAssigned || selectedKeys.includes(tool.key);
                      return (
                        <label
                          key={tool.key}
                          className={`flex items-start gap-3 rounded-lg border p-3 ${
                            alreadyAssigned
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
                              <span className="text-sm font-mono text-fg">{tool.name}</span>
                              {alreadyAssigned && (
                                <span className="text-[10px] text-success-fg">Already added</span>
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
          <nav aria-label="MCP tool pages" className="flex items-center justify-between border-t border-tint/[0.06] px-6 py-3">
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
            {assignedKeys.size} already added · {selectedTools.length} selected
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
              className={`${buttonClass} flex items-center gap-2 bg-amber-400 text-surface hover:bg-amber-300`}
            >
              {busy ? "Adding…" : `Add ${selectedTools.length || ""} selected`}
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}
