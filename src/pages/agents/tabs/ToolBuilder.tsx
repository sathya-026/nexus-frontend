// src/pages/agents/tabs/ToolBuilder.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useOutletContext } from "react-router-dom";
import {
  useCreateTool,
  useDeleteTool,
  useTools,
  useUpdateTool,
} from "../../../hooks/useTools";
import type { Agent, Tool } from "../../../types";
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
  `w-full bg-[#0c0c18] border rounded-lg px-3 py-2 text-sm text-white
   placeholder-white/15 focus:outline-none focus:ring-1 transition-colors
   ${err
    ? "border-red-500/40 focus:ring-red-500/20"
    : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
  }`;

function FLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs text-white/35 mb-1.5 uppercase tracking-wider font-medium">
      {children}
    </label>
  );
}

function FError({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-red-400">{children}</p>;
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

    if (editing) {
      await updateTool.mutateAsync({
        id: editing.id,
        data: { ...payload, headers: null },
      }, {
        onSuccess: () => {
          toast.success('Tool updated successfully');
        },
        onError: () => {
          toast.error('Failed to update tool', { description: 'Please try again later!' });
        }
      });
    } else {
      await createTool.mutateAsync(payload, {
        onSuccess: () => {
          toast.success('Tool created successfully');
        },
        onError: () => {
          toast.error('Failed to create tool', { description: 'Please try again later!' });
        }
      });
    }
    onDone();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-surface-raised border border-surface-border rounded-xl p-6 space-y-5"
    >
      <h3 className="text-white text-sm font-medium">
        {editing ? "Edit tool" : "New tool"}
      </h3>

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
            <button
              type="button"
              onClick={() => append({ key: "", value: "" })}
              className="text-xs text-amber-400/70 hover:text-amber-400 transition-colors"
            >
              + Add header
            </button>
          </div>
          {fields.length === 0 && (
            <p className="text-white/20 text-xs">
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
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="p-2 text-white/20 hover:text-red-400 hover:bg-red-500/10
                           rounded-lg transition-colors"
                >
                  <i className="ti ti-x text-sm" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>)}

      {/* Parameters schema */}
      <div>
        <FLabel>Parameters schema (JSON Schema)</FLabel>
        <p className="text-white/20 text-xs mb-2">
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
        <div className="w-9 h-5 bg-white/10 peer-checked:bg-amber-500 rounded-full
                        relative transition-colors after:content-[''] after:absolute
                        after:top-0.5 after:left-0.5 after:w-4 after:h-4
                        after:bg-white after:rounded-full after:transition-transform
                        peer-checked:after:translate-x-4" />
        <span className="text-sm text-white/50">Active</span>
      </label>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 text-sm text-white/35 hover:text-white/60
                     hover:bg-white/5 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50
                     text-surface text-sm font-medium rounded-lg transition-colors"
        >
          {isSubmitting ? "Saving…" : editing ? "Save changes" : "Create tool"}
        </button>
      </div>
    </form>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

export function ToolBuilder() {
  const { agent } = useOutletContext<Ctx>();
  const { canManageTools } = useRole();
  const { data: tools = [], isLoading } = useTools(agent.id);
  const deleteTool = useDeleteTool(agent.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Tool | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (t: Tool) => { setEditing(t); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  return (
    <div className="max-w-2xl space-y-6">

      {/* Header */}
      {
        agent.accessType === 'public' && <PublicAgentWarning context="tools" />
      }
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h2 className="text-white text-base font-medium">Tools</h2>
          <p className="text-white/30 text-sm mt-0.5">
            HTTP endpoints the agent can call during a conversation.
          </p>
        </div>
        {!formOpen && canManageTools && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                       text-surface text-sm font-medium rounded-lg transition-colors"
          >
            <i className="ti ti-plus text-sm" aria-hidden="true" />
            New tool
          </button>
        )}
      </div>

      {/* Form */}
      {formOpen && (
        <ToolForm agentId={agent.id} editing={editing} onDone={closeForm} />
      )}

      {/* Tool list */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-16 bg-surface-raised border border-surface-border
                                    rounded-lg animate-pulse" />
          ))}
        </div>
      ) : tools.length === 0 && !formOpen ? (
        <div className="border border-dashed border-surface-border rounded-xl p-12 text-center">
          <i className="ti ti-plug text-2xl text-white/10 block mb-3" aria-hidden="true" />
          <p className="text-white/30 text-sm">No tools configured</p>
          <p className="text-white/15 text-xs mt-1">
            Connect APIs your agent can call during conversations
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {tools.map((tool) => (
            <div
              key={tool.id}
              className="flex items-center gap-3 bg-surface-raised border border-surface-border
                         rounded-lg px-4 py-3"
            >
              <span className="shrink-0 text-[10px] font-mono font-medium px-1.5 py-0.5
                               bg-white/5 text-white/30 rounded">
                {tool.httpMethod}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-white/70 text-sm font-mono">{tool.name}</p>
                <p className="text-white/25 text-xs truncate mt-0.5">{tool.endpointUrl}</p>
              </div>
              <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${tool.isActive
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-white/5 text-white/25"
                }`}>
                {tool.isActive ? "Active" : "Inactive"}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => openEdit(tool)}
                  className="p-1.5 text-white/20 hover:text-white/60
                             hover:bg-white/5 rounded-lg transition-colors"
                  aria-label={`Edit ${tool.name}`}
                >
                  <i className="ti ti-edit text-sm" aria-hidden="true" />
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`Delete tool "${tool.name}"?`))
                      deleteTool.mutate(tool.id);
                  }}
                  className="p-1.5 text-white/20 hover:text-red-400
                             hover:bg-red-500/10 rounded-lg transition-colors"
                  aria-label={`Delete ${tool.name}`}
                >
                  <i className="ti ti-trash text-sm" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}