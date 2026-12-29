// src/pages/agents/tabs/Settings.tsx
import { Button } from "../../../components/ui/Button";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AgentAccessEnum, type Agent } from "../../../types";
import { useUpdateAgent, useDeleteAgent } from "../../../hooks/useAgents";
import { LLM_MODELS } from "../../../common/constants";
import { useToast } from "../../../hooks/useToast";

// ── Shared field primitives ─────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs text-fg-muted mb-1.5 font-medium uppercase tracking-wider">
      {children}
    </label>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="text-danger-fg text-xs mt-1.5">{children}</p>;
}

function inputCls(err: boolean) {
  return `w-full bg-app border rounded-lg px-4 py-2.5 text-sm text-fg
          placeholder-fg-subtle focus:outline-none focus:ring-1 transition-colors
          ${err
      ? "border-red-500/40 focus:ring-red-500/20"
      : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
    }`;
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] font-medium uppercase tracking-widest text-fg-subtle mb-5">
      {children}
    </h2>
  );
}

const schema = z.object({
  name: z.string().min(2).max(60),
  systemPrompt: z.string().min(10),
  welcomeMessage: z.string().min(1),
  llmProvider: z.string().min(2).max(30),
  llmModel: z.string().min(2).max(30),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accessType: z.enum(AgentAccessEnum),
  position: z.enum(["bottom-right", "bottom-left"]),
  allowedDomains: z.string().optional(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const ic = (err: boolean) =>
  `w-full bg-app border rounded-lg px-4 py-2.5 text-sm text-fg
   placeholder-fg-subtle focus:outline-none focus:ring-1 transition-colors
   ${err ? "border-red-500/40 focus:ring-red-500/20"
    : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"}`;

export function Settings({
  agent,
  onClose,
}: {
  agent: Agent;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const updateAgent = useUpdateAgent(agent.id);
  const deleteAgent = useDeleteAgent();
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const {
    register, handleSubmit, watch, setValue, reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: agent.name,
      systemPrompt: agent.systemPrompt,
      welcomeMessage: agent.widgetConfig?.welcomeMessage ?? "",
      primaryColor: agent.widgetConfig?.primaryColor ?? "#f59e0b",
      position: agent.widgetConfig?.position ?? "bottom-right",
      accessType: agent.accessType ?? 'private',
      allowedDomains: agent.allowedDomains ?? "",
      isActive: agent.isActive,
      llmProvider: agent.llmProvider ?? "openai",
      llmModel: agent.llmModel ?? "gpt-4o-mini",
    },
  });

  const watchedColor = watch("primaryColor");
  const watchedProvider = watch("llmProvider");
  const availableModels = LLM_MODELS[watchedProvider];

  const onSubmit = async (data: FormValues) => {
    await updateAgent.mutateAsync({
      name: data.name,
      systemPrompt: data.systemPrompt,
      accessType: data.accessType,
      allowedDomains: data.allowedDomains ?? "",
      llmProvider: data.llmProvider,
      llmModel: data.llmModel,
      isActive: data.isActive,
      widgetConfig: {
        welcomeMessage: data.welcomeMessage,
        primaryColor: data.primaryColor,
        position: data.position,
      },
    }, {
      onSuccess: () => {
        toast.success('Agent updated successfully');
      }
    });
    reset(data);
  };

  const handleDelete = async () => {
    if (!window.confirm(
      `Permanently delete "${agent.name}"?\n\nThis removes all documents, tools, and conversation history.`
    )) return;
    setDeleteErr(null);
    try {
      await deleteAgent.mutateAsync(agent.id);
      navigate("/agents");
    } catch {
      setDeleteErr("Failed to delete agent. Please try again.");
    }
  };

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
        aria-labelledby="agent-settings-title"
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-tint/[0.07] px-6 py-4">
          <div>
            <h2 id="agent-settings-title" className="text-base font-medium text-fg">Agent settings</h2>
            <p className="mt-1 text-xs text-fg-muted">Manage identity, model, widget appearance, and security.</p>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            aria-label="Close agent settings"
            onClick={onClose}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>

        <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
          <div className="mx-auto max-w-[640px]">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-10">

        {/* ── Identity ───────────────────────────────────────── */}
        <section>
          <SectionHeading>Identity</SectionHeading>
          <div className="space-y-5">

            <div>
              <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
                Agent name
              </label>
              <input {...register("name")} className={ic(!!errors.name)} />
              {errors.name && <p className="mt-1 text-xs text-danger-fg">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
                System prompt
              </label>
              <textarea
                {...register("systemPrompt")}
                rows={6}
                className={`${ic(!!errors.systemPrompt)} resize-none`}
              />
              {errors.systemPrompt && (
                <p className="mt-1 text-xs text-danger-fg">{errors.systemPrompt.message}</p>
              )}
            </div>


            {/* Access Type */}
            <div>
              <Label>Access</Label>
              <select
                {...register("accessType")}
                className={`${inputCls(false)} cursor-pointer`}
              >
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
              {errors.accessType && <p className="mt-1 text-xs text-danger-fg">{errors.accessType.message}</p>}

            </div>

            {/* Active toggle */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input {...register("isActive")} type="checkbox" className="sr-only peer" />
              <div className="w-9 h-5 bg-tint/10 peer-checked:bg-amber-500 rounded-full relative
                              transition-colors after:content-[''] after:absolute after:top-0.5
                              after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full
                              after:transition-transform peer-checked:after:translate-x-4" />
              <div>
                <span className="text-sm text-fg-secondary">Active</span>
                <p className="text-fg-subtle text-xs">
                  Inactive agents reject all widget requests.
                </p>
              </div>
            </label>

          </div>
        </section>

        <div className="border-t border-surface-border" />

        {/* ── Model ──────────────────────────────────────────────── */}
        <section>
          <SectionHeading>Language model</SectionHeading>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Provider */}
            <div>
              <Label>Provider</Label>
              <select
                {...register("llmProvider", {
                  onChange: () => setValue("llmModel", LLM_MODELS[watchedProvider]?.[0]?.value ?? ""),
                })}
                className={`${inputCls(!!errors.llmProvider)} cursor-pointer`}
              >
                <option value="openai">OpenAI</option>
                <option disabled value="anthropic">Anthropic</option>
                <option value="gemini">Google</option>
              </select>
              {errors.llmProvider && <FieldError>{errors.llmProvider.message}</FieldError>}
            </div>

            {/* Model */}
            <div>
              <Label>Model</Label>
              <select
                {...register("llmModel")}
                className={`${inputCls(!!errors.llmModel)} cursor-pointer`}
              >
                {availableModels.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              {errors.llmModel && <FieldError>{errors.llmModel.message}</FieldError>}
            </div>
          </div>
        </section>


        {/* ── Widget ─────────────────────────────────────────── */}
        <section>
          <SectionHeading>Widget appearance</SectionHeading>
          <div className="space-y-5">

            <div>
              <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
                Welcome message
              </label>
              <input {...register("welcomeMessage")} className={ic(!!errors.welcomeMessage)} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
                  Accent colour
                </label>
                <div className="flex items-center gap-3 rounded-lg px-3 py-2 border
                                bg-app border-surface-border">
                  <input
                    {...register("primaryColor")}
                    type="color"
                    className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <span className="text-sm text-fg-muted font-mono">{watchedColor}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
                  Position
                </label>
                <select {...register("position")} className={`${ic(false)} cursor-pointer`}>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                </select>
              </div>
            </div>

          </div>
        </section>

        <div className="border-t border-surface-border" />

        {/* ── Security ───────────────────────────────────────── */}
        <section>
          <SectionHeading>Security</SectionHeading>
          <div>
            <label className="block text-xs text-fg-muted mb-1.5 uppercase tracking-wider font-medium">
              Allowed domains
              <span className="ml-1.5 normal-case tracking-normal text-fg-subtle font-normal">
                — optional
              </span>
            </label>
            <input
              {...register("allowedDomains")}
              placeholder="acme.com, app.acme.com"
              className={ic(false)}
            />
            <p className="text-fg-subtle text-xs mt-1.5">
              Leave empty to allow all origins.
            </p>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="unstyled" size="none"
            type="submit"
            disabled={isSubmitting || !isDirty}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400
                       disabled:opacity-40 text-on-accent text-sm font-medium
                       rounded-lg transition-colors disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </div>

            </form>

            {/* ── Danger zone ────────────────────────────────────────── */}
            <div className="mt-16 pt-8 border-t border-red-500/15">
              <SectionHeading>Danger zone</SectionHeading>
              <div className="flex items-center justify-between p-4 rounded-xl
                        border border-red-500/15 bg-red-500/5">
                <div>
                  <p className="text-fg-secondary text-sm font-medium">Delete this agent</p>
                  <p className="text-fg-subtle text-xs mt-0.5">
                    Permanently removes all documents, tools, and conversation history.
                  </p>
                </div>
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={handleDelete}
                  className="shrink-0 ml-4 px-4 py-2 border border-red-500/30 text-danger-fg
                       hover:bg-red-500/10 text-sm rounded-lg transition-colors"
                >
                  Delete agent
                </Button>
              </div>
              {deleteErr && (
                <p className="mt-3 text-xs text-danger-fg">{deleteErr}</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}