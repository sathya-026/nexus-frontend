// src/pages/agents/tabs/ToolBuilder.tsx
import { Button } from "../../../components/ui/Button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useOutletContext } from "react-router-dom";
import {
  useCreateTool,
  useDeleteTool,
  useTools,
  useUpdateTool,
} from "../../../hooks/useTools";
import type { Agent, Tool } from "../../../types";
import type { ToolView } from "../../../api/mcp";
import { McpToolPickerModal } from "../../../components/McpToolPickerModal";
import { useAgentMcpTools, useMcpServers } from "../../../hooks/useMcp";
import { toolSchemas, type ToolCreateFormData } from "../../../types/schemas";
import { useToast } from "../../../hooks/useToast";
import { useRole } from "../../../hooks/useRole";
import { PublicAgentWarning } from "../../components/PublicAgentWarning";

type Ctx = { agent: Agent };

const DEFAULT_PARAMS = JSON.stringify(
  {
    type: "object",
    properties: { query: { type: "string", description: "The input" } },
    required: ["query"],
  },
  null,
  2
);

// ── Shared form primitives ──────────────────────────────────────────────────

const ic = (err: boolean) =>
  `w-full bg-app border rounded-lg px-3 py-2 text-sm text-fg
   placeholder-fg-subtle focus:outline-none focus:ring-1 transition-colors
   ${err
    ? "border-red-500/40 focus:ring-red-500/20"
    : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
  }`;

function FLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
      {children}
    </label>
  );
}

function FError({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-danger-fg">{children}</p>;
}

function ToolFormModal({
  editing,
  onClose,
  children,
}: {
  editing: Tool | null;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="http-tool-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-tint/[0.07] px-6 py-4">
          <div>
            <h2 id="http-tool-modal-title" className="text-base font-medium text-fg">
              {editing ? "Edit HTTP tool" : "Add HTTP endpoint"}
            </h2>
            <p className="mt-1 text-xs text-fg-muted">
              Configure the endpoint and parameters this agent can call.
            </p>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            aria-label="Close HTTP tool form"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>
        <div className="min-h-0 overflow-y-auto p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}

// ── Tool form ───────────────────────────────────────────────────────────────

function ToolForm({
  agentId,
  editing,
  onDone,
}: {
  agentId: string;
  editing: Tool | null;
  onDone: () => void;
}) {
  const createTool = useCreateTool(agentId);
  const updateTool = useUpdateTool(agentId);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ToolCreateFormData>({
    resolver: zodResolver(toolSchemas.create),
    defaultValues: editing
      ? {
        name: editing.name,
        description: editing.description,
        httpMethod: editing.httpMethod,
        endpointUrl: editing.endpointUrl,
        headers: [],
        parametersSchema: JSON.stringify(editing.parametersSchema, null, 2),
        isActive: editing.isActive,
      }
      : {
        httpMethod: "POST",
        headers: [],
        parametersSchema: DEFAULT_PARAMS,
        isActive: true,
      },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "headers",
  });

  const onSubmit = async (data: ToolCreateFormData) => {
    const payload = {
      name: data.name,
      description: data.description,
      httpMethod: data.httpMethod,
      endpointUrl: data.endpointUrl,
      headers: Object.fromEntries(
        (data.headers ?? []).map((h) => [h.key, h.value])
      ),
      parametersSchema: JSON.parse(data.parametersSchema),
      isActive: data.isActive,
    };

    try {
      if (editing) {
        await updateTool.mutateAsync({
          id: editing.id,
          data: { ...payload, headers: null },
        });
        toast.success("Tool updated successfully");
      } else {
        await createTool.mutateAsync(payload);
        toast.success("Tool created successfully");
      }
      onDone();
    } catch {
      toast.error(
        editing ? "Failed to update tool" : "Failed to create tool",
        { description: "Please review the tool details and try again." },
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      {/* Name */}
      <div>
        <FLabel>Function name</FLabel>
        <input {...register("name")} placeholder="search_orders" className={ic(!!errors.name)} />
        {errors.name && <FError>{errors.name.message}</FError>}
      </div>

      {/* Description */}
      <div>
        <FLabel>Description</FLabel>
        <textarea
          {...register("description")}
          rows={3}
          placeholder="Search the orders database by customer email or order ID. Use when the user asks about their order status."
          className={`${ic(!!errors.description)} resize-none`}
        />
        {errors.description && <FError>{errors.description.message}</FError>}
      </div>

      {/* Method + URL */}
      <div className="grid grid-cols-[120px_1fr] gap-3">
        <div>
          <FLabel>Method</FLabel>
          <select
            {...register("httpMethod")}
            className={`${ic(false)} cursor-pointer`}
          >
            {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <FLabel>Endpoint URL</FLabel>
          <input
            {...register("endpointUrl")}
            type="url"
            placeholder="https://api.example.com/search"
            className={ic(!!errors.endpointUrl)}
          />
          {errors.endpointUrl && (
            <FError>{errors.endpointUrl.message}</FError>
          )}
        </div>
      </div>

      {/* Headers */}
      {!editing && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <FLabel>Headers</FLabel>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => append({ key: "", value: "" })}
              className="text-xs text-accent-fg hover:text-accent-fg transition-colors"
            >
              + Add header
            </Button>
          </div>
          {fields.length === 0 && (
            <p className="text-fg-subtle text-xs">
              No headers. Values are encrypted at rest.
            </p>
          )}
          <div className="space-y-2">
            {fields.map((field, i) => (
              <div key={field.id} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  {...register(`headers.${i}.key`)}
                  placeholder="Authorization"
                  className={ic(false)}
                />
                <input
                  {...register(`headers.${i}.value`)}
                  placeholder="Bearer sk-…"
                  className={ic(false)}
                  type="password"
                />
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => remove(i)}
                  className="p-2 text-fg-subtle hover:text-danger-fg hover:bg-red-500/10
                           rounded-lg transition-colors"
                >
                  <i className="ti ti-x text-sm" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        </div>)}

      {/* Parameters schema */}
      <div>
        <FLabel>Parameters schema (JSON Schema)</FLabel>
        <p className="text-fg-subtle text-xs mb-2">
          Passed to the LLM as the function's parameter definition.
        </p>
        <textarea
          {...register("parametersSchema")}
          rows={8}
          spellCheck={false}
          className={`${ic(!!errors.parametersSchema)} font-mono text-xs resize-none`}
        />
        {errors.parametersSchema && <FError>{errors.parametersSchema.message}</FError>}
      </div>

      {/* Active toggle */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input {...register("isActive")} type="checkbox" className="sr-only peer" />
        <div className="w-9 h-5 bg-tint/10 peer-checked:bg-amber-500 rounded-full
                        relative transition-colors after:content-[''] after:absolute
                        after:top-0.5 after:left-0.5 after:w-4 after:h-4
                        after:bg-white after:rounded-full after:transition-transform
                        peer-checked:after:translate-x-4" />
        <span className="text-sm text-fg-muted">Active</span>
      </label>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <Button variant="unstyled" size="none"
          type="button"
          onClick={onDone}
          className="px-4 py-2 text-sm text-fg-muted hover:text-fg-secondary
                     hover:bg-tint/5 rounded-lg transition-colors"
        >
          Cancel
        </Button>
        <Button variant="unstyled" size="none"
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50
                     text-surface text-sm font-medium rounded-lg transition-colors"
        >
          {isSubmitting ? "Saving…" : editing ? "Save changes" : "Create tool"}
        </Button>
      </div>
    </form>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

export function ToolBuilder() {
  const { agent } = useOutletContext<Ctx>();
  const { canManageTools } = useRole();
  const { data: tools = [], isLoading } = useTools(agent.id);
  const { data: agentTools = [], isLoading: agentToolsLoading, error: agentToolsError } = useAgentMcpTools(agent.id);
  const { data: mcpServers = [], isLoading: mcpServersLoading, error: mcpServersError } = useMcpServers();
  const deleteTool = useDeleteTool(agent.id);

  const [formOpen, setFormOpen] = useState(false);
  const [mcpPickerOpen, setMcpPickerOpen] = useState(false);
  const [editing, setEditing] = useState<Tool | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (t: Tool) => { setEditing(t); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };
  const httpTools = tools.filter((tool) => tool.type === "http");
  const assignedMcpTools = agentTools.filter(
    (tool) => tool.type === "mcp_internal" || tool.type === "mcp_external",
  );
  const assignedPlatformTools = assignedMcpTools.filter((tool) => tool.type === "mcp_internal");
  const assignedImportedTools = assignedMcpTools.filter((tool) => tool.type === "mcp_external");
  const serverNames = new Map(mcpServers.map((server) => [server.id, server.name]));
  const isToolsLoading = isLoading || agentToolsLoading;
  const hasTools = httpTools.length > 0 || assignedMcpTools.length > 0;

  const renderMcpTool = (tool: ToolView) => {
    const isActive = tool.isEnabled ?? tool.isActive;
    const sourceName = tool.mcpServerId ? serverNames.get(tool.mcpServerId) : undefined;
    const isPlatform = tool.type === "mcp_internal";
    return (
      <div
        key={tool.id}
        className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-raised px-4 py-3"
      >
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
          isPlatform ? "bg-violet-400/10 text-violet-200/75 light:text-violet-700" : "bg-sky-400/10 text-sky-200/75 light:text-sky-700"
        }`}>
          {isPlatform ? "PLATFORM" : "MCP"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-sm text-fg">{tool.name}</p>
          <p className="mt-0.5 truncate text-xs text-fg-subtle">
            {sourceName || (isPlatform ? "Platform tools" : "Imported MCP")}
            {(tool.descriptionOverride || tool.description) && ` · ${tool.descriptionOverride || tool.description}`}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
          isActive ? "bg-emerald-500/10 text-success-fg" : "bg-tint/5 text-fg-subtle"
        }`}>
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>
    );
  };

  return (
    <div className="max-w-3xl space-y-6">

      {/* Header */}
      {
        agent.accessType === 'public' && <PublicAgentWarning context="tools" />
      }
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col">
          <h2 className="text-fg text-base font-medium">Tools</h2>
          <p className="text-fg-subtle text-sm mt-0.5">
            HTTP endpoints and MCP tools available to this agent.
          </p>
        </div>
        {canManageTools && (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="unstyled" size="none"
              type="button"
              onClick={openCreate}
              className="flex items-center gap-2 rounded-lg border border-tint/10 px-4 py-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-tint/5"
            >
              <i className="ti ti-plus text-sm" aria-hidden="true" />
              Add HTTP tool
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              disabled={mcpServersLoading || !!mcpServersError}
              onClick={() => setMcpPickerOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <i className="ti ti-plug-connected text-sm" aria-hidden="true" />
              Add MCP tools
            </Button>
          </div>
        )}
      </div>

      {!canManageTools && (
        <p className="rounded-lg border border-amber-500/15 bg-amber-500/[0.04] p-3 text-xs text-accent-fg">
          You can view the tools assigned to this agent, but only admins and owners can add or edit tools.
        </p>
      )}
      {mcpServersError && canManageTools && (
        <p role="alert" className="rounded-lg border border-red-500/15 bg-red-500/[0.04] p-3 text-xs text-danger-fg">
          Could not load MCP connections. Refresh the page before adding MCP tools.
        </p>
      )}

      {isToolsLoading ? (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-16 bg-surface-raised border border-surface-border
                                    rounded-lg animate-pulse" />
          ))}
        </div>
      ) : agentToolsError ? (
        <p role="alert" className="rounded-lg border border-red-500/15 bg-red-500/[0.04] p-4 text-sm text-danger-fg">
          Could not load this agent’s assigned MCP tools.
        </p>
      ) : !hasTools ? (
        <div className="border border-dashed border-surface-border rounded-xl p-12 text-center">
          <i className="ti ti-plug text-2xl text-fg-subtle block mb-3" aria-hidden="true" />
          <p className="text-fg-subtle text-sm">No tools configured</p>
          <p className="text-fg-subtle text-xs mt-1">
            Add an HTTP endpoint or choose platform and imported MCP tools.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {httpTools.length > 0 && (
            <section className="space-y-2">
              <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-fg-muted">HTTP endpoints</h3>
              {httpTools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-raised px-4 py-3"
                >
                  <span className="shrink-0 rounded bg-tint/5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-fg-muted">
                    {tool.httpMethod}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm text-fg">{tool.name}</p>
                    <p className="mt-0.5 truncate text-xs text-fg-subtle">{tool.endpointUrl}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    tool.isActive ? "bg-emerald-500/10 text-success-fg" : "bg-tint/5 text-fg-subtle"
                  }`}>
                    {tool.isActive ? "Active" : "Inactive"}
                  </span>
                  {canManageTools && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="unstyled" size="none"
                        type="button"
                        onClick={() => openEdit(tool)}
                        className="rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-tint/5 hover:text-fg-secondary"
                        aria-label={`Edit ${tool.name}`}
                      >
                        <i className="ti ti-edit text-sm" aria-hidden="true" />
                      </Button>
                      <Button variant="unstyled" size="none"
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete tool "${tool.name}"?`))
                            deleteTool.mutate(tool.id);
                        }}
                        className="rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-red-500/10 hover:text-danger-fg"
                        aria-label={`Delete ${tool.name}`}
                      >
                        <i className="ti ti-trash text-sm" aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          {assignedPlatformTools.length > 0 && (
            <section className="space-y-2">
              <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-fg-muted">Platform tools</h3>
              {assignedPlatformTools.map(renderMcpTool)}
            </section>
          )}
          {assignedImportedTools.length > 0 && (
            <section className="space-y-2">
              <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-fg-muted">Imported MCP tools</h3>
              {assignedImportedTools.map(renderMcpTool)}
            </section>
          )}
        </div>
      )}

      {formOpen && (
        <ToolFormModal editing={editing} onClose={closeForm}>
          <ToolForm agentId={agent.id} editing={editing} onDone={closeForm} />
        </ToolFormModal>
      )}

      {mcpPickerOpen && !mcpServersError && (
        <McpToolPickerModal
          agentId={agent.id}
          agentName={agent.name}
          servers={mcpServers}
          assignedTools={assignedMcpTools}
          onClose={() => setMcpPickerOpen(false)}
        />
      )}
    </div>
  );
}