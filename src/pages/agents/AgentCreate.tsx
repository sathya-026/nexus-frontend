// src/pages/agents/AgentCreate.tsx
import { Button } from "../../components/ui/Button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useCreateAgent } from "../../hooks/useAgents";
import { LLM_MODELS } from "../../common/constants";
import { agentSchemas, type AgentCreateFormData } from "../../types/schemas";
import { useToast } from "../../hooks/useToast";

// ── Shared field primitives ─────────────────────────────────────────────────

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs text-fg-muted mb-1.5 font-medium">
      {children}
    </label>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-fg-subtle text-xs mt-1">{children}</p>;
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

// ── Modal ───────────────────────────────────────────────────────────────────

export function AgentCreate() {
  const navigate = useNavigate();
  const createAgent = useCreateAgent();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AgentCreateFormData>({
    resolver: zodResolver(agentSchemas.create),
    defaultValues: {
      primaryColor: "#f59e0b",
      position: "bottom-right",
      welcomeMessage: "Hi! How can I help you today?",
      llmProvider: "openai",
      llmModel: "gpt-4o-mini",
    },
  });

  const watchedColor = watch("primaryColor");
  const watchedProvider = watch("llmProvider");
  const availableModels = LLM_MODELS[watchedProvider];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) navigate("/agents");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, navigate]);

  const onSubmit = async (data: AgentCreateFormData) => {
    console.log(data)
    const agent = await createAgent.mutateAsync({
      name: data.name,
      systemPrompt: data.systemPrompt,
      allowedDomains: data.allowedDomains ?? "",
      accessType: data.accessType ?? "private",
      llmProvider: data.llmProvider,
      llmModel: data.llmModel,
      widgetConfig: {
        primaryColor: data.primaryColor,
        position: data.position,
        welcomeMessage: data.welcomeMessage,
      },
    }, {
      onSuccess: () => {
        toast.success('Agent created successfully');
      },
      onError: () => {
        toast.error("Failed to create agent. Please try again later.");
      }
    });

    navigate(`/agents/${agent.id}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) navigate("/agents");
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-agent-title"
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-tint/10 bg-surface-raised shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-tint/[0.07] px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-accent-fg">
              <i className="ti ti-sparkles text-xl" aria-hidden="true" />
            </div>
            <div>
              <h1 id="create-agent-title" className="text-xl font-medium text-fg">Create a new agent</h1>
              <p className="mt-1 text-sm text-fg-muted">
                Set the basics now. You can refine the agent and its tools later.
              </p>
            </div>
          </div>
          <Button variant="unstyled" size="none"
            type="button"
            aria-label="Close create agent dialog"
            disabled={isSubmitting}
            onClick={() => navigate("/agents")}
            className="rounded-lg p-2 text-fg-muted transition-colors hover:bg-tint/5 hover:text-fg disabled:opacity-40"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </header>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
            <section>
              <SectionHeading>Agent basics</SectionHeading>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="agent-name">Agent name</Label>
                  <input
                    {...register("name")}
                    id="agent-name"
                    type="text"
                    placeholder="e.g., Support Assistant"
                    className={inputCls(!!errors.name)}
                  />
                  {errors.name && <FieldError>{errors.name.message}</FieldError>}
                </div>

                <div>
                  <Label htmlFor="agent-system-prompt">Instructions</Label>
                  <textarea
                    {...register("systemPrompt")}
                    id="agent-system-prompt"
                    rows={4}
                    placeholder="Describe what this agent does, who it helps, and how it should respond."
                    className={`${inputCls(!!errors.systemPrompt)} resize-y`}
                  />
                  {errors.systemPrompt && <FieldError>{errors.systemPrompt.message}</FieldError>}
                  <Hint>These instructions guide the agent’s behavior and personality.</Hint>
                </div>

                <div>
                  <Label htmlFor="agent-access">Who can use this agent?</Label>
                  <select
                    {...register("accessType")}
                    id="agent-access"
                    className={`${inputCls(false)} cursor-pointer`}
                  >
                    <option value="private">Private — only people in your workspace</option>
                    <option value="public">Public — anyone with access to the widget</option>
                  </select>
                  {errors.accessType && <FieldError>{errors.accessType.message}</FieldError>}
                </div>
              </div>
            </section>

            <section className="border-t border-tint/[0.06] pt-6">
              <SectionHeading>AI model</SectionHeading>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="agent-provider">Provider</Label>
                  <select
                    {...register("llmProvider")}
                    id="agent-provider"
                    className={`${inputCls(false)} cursor-pointer`}
                  >
                    <option value="openai">OpenAI</option>
                    <option disabled value="anthropic">Anthropic</option>
                    <option value="gemini">Google</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="agent-model">Model</Label>
                  <select
                    {...register("llmModel")}
                    id="agent-model"
                    className={`${inputCls(!!errors.llmModel)} cursor-pointer`}
                  >
                    {availableModels.map((model) => (
                      <option key={model.value} value={model.value}>{model.label}</option>
                    ))}
                  </select>
                  {errors.llmModel && <FieldError>{errors.llmModel.message}</FieldError>}
                </div>
              </div>
            </section>

            <section className="border-t border-tint/[0.06] pt-6">
              <SectionHeading>Widget appearance</SectionHeading>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="agent-welcome">Welcome message</Label>
                  <input
                    {...register("welcomeMessage")}
                    id="agent-welcome"
                    type="text"
                    placeholder="Hi! How can I help you today?"
                    className={inputCls(!!errors.welcomeMessage)}
                  />
                  {errors.welcomeMessage && <FieldError>{errors.welcomeMessage.message}</FieldError>}
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_88px] gap-4">
                  <div>
                    <Label htmlFor="agent-color">Accent color</Label>
                    <input
                      {...register("primaryColor")}
                      id="agent-color"
                      type="text"
                      placeholder="#f59e0b"
                      className={inputCls(!!errors.primaryColor)}
                    />
                    {errors.primaryColor && <FieldError>{errors.primaryColor.message}</FieldError>}
                    <Hint>Use a hex color, such as #f59e0b.</Hint>
                  </div>
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-fg-muted">Preview</span>
                    <div
                      aria-label="Accent color preview"
                      style={{ backgroundColor: watchedColor }}
                      className="h-[42px] rounded-lg border border-tint/10 shadow-inner"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="agent-position">Widget position</Label>
                  <select
                    {...register("position")}
                    id="agent-position"
                    className={`${inputCls(false)} cursor-pointer`}
                  >
                    <option value="bottom-right">Bottom right</option>
                    <option value="bottom-left">Bottom left</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="border-t border-tint/[0.06] pt-6">
              <SectionHeading>Allowed domains <span className="font-normal normal-case tracking-normal text-fg-subtle">(optional)</span></SectionHeading>
              <Label htmlFor="agent-domains">Where the widget can be embedded</Label>
              <input
                {...register("allowedDomains")}
                id="agent-domains"
                type="text"
                placeholder="example.com, app.example.com"
                className={inputCls(false)}
              />
              <Hint>Comma-separated domains. Leave empty to allow all origins.</Hint>
            </section>
          </div>

          <footer className="flex flex-col-reverse gap-3 border-t border-tint/[0.07] bg-surface-raised px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <Button variant="unstyled" size="none"
              type="button"
              disabled={isSubmitting}
              onClick={() => navigate("/agents")}
              className="rounded-lg border border-tint/10 px-5 py-2.5 text-sm font-medium text-fg-secondary transition-colors hover:border-tint/20 hover:text-fg disabled:opacity-40"
            >
              Cancel
            </Button>
            <Button variant="unstyled" size="none"
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-2.5 text-sm font-semibold text-on-accent transition-all hover:shadow-lg hover:shadow-amber-400/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <i className="ti ti-loader-2 animate-spin" aria-hidden="true" />
                  Creating agent…
                </>
              ) : (
                <>
                  <i className="ti ti-plus" aria-hidden="true" />
                  Create agent
                </>
              )}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}
