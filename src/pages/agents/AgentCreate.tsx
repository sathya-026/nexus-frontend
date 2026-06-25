// src/pages/agents/AgentCreate.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useCreateAgent } from "../../hooks/useAgents";
import { LLM_MODELS } from "../../common/constants";
import { agentSchemas, type AgentCreateFormData } from "../../types/schemas";
import { useToast } from "../../hooks/useToast";

// ── Shared field primitives ─────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs text-white/40 mb-1.5 font-medium uppercase tracking-wider">
      {children}
    </label>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-white/20 text-xs mt-1">{children}</p>;
}

function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="text-red-400 text-xs mt-1.5">{children}</p>;
}

function inputCls(err: boolean) {
  return `w-full bg-[#0c0c18] border rounded-lg px-4 py-2.5 text-sm text-white
          placeholder-white/15 focus:outline-none focus:ring-1 transition-colors
          ${err
      ? "border-red-500/40 focus:ring-red-500/20"
      : "border-surface-border focus:border-amber-400/40 focus:ring-amber-400/20"
    }`;
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] font-medium uppercase tracking-widest text-white/30 mb-5">
      {children}
    </h2>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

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

  const onSubmit = async (data: AgentCreateFormData) => {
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
    <div className="min-h-screen bg-gradient-to-b from-surface-base to-surface-raised p-6 lg:p-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-light text-white mb-2">New Agent</h1>
          <p className="text-white/40">
            Configure your AI agent's behavior, knowledge base, and appearance.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
          {/* ─── Core Configuration ───────────────────────────────── */}
          <section>
            <SectionHeading>Core Configuration</SectionHeading>

            <div className="space-y-4">
              {/* Name */}
              <div>
                <Label>Agent Name</Label>
                <input
                  {...register("name")}
                  type="text"
                  placeholder="e.g., Support Assistant"
                  className={inputCls(!!errors.name)}
                />
                {errors.name && <FieldError>{errors.name.message}</FieldError>}
              </div>

              {/* System Prompt */}
              <div>
                <Label>System Prompt</Label>
                <textarea
                  {...register("systemPrompt")}
                  rows={5}
                  placeholder="You are a helpful customer support assistant..."
                  className={`${inputCls(!!errors.systemPrompt)} resize-none`}
                />
                {errors.systemPrompt && (
                  <FieldError>{errors.systemPrompt.message}</FieldError>
                )}
                <Hint>This shapes the agent's behavior and personality.</Hint>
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
                {errors.accessType && (
                  <FieldError>{errors.accessType.message}</FieldError>
                )}
              </div>
            </div>
          </section>

          {/* ─── Widget Appearance ────────────────────────────────── */}
          <section>
            <SectionHeading>Widget Appearance</SectionHeading>

            <div className="space-y-4">
              {/* Welcome Message */}
              <div>
                <Label>Welcome Message</Label>
                <input
                  {...register("welcomeMessage")}
                  type="text"
                  placeholder="Hi! How can I help you today?"
                  className={inputCls(!!errors.welcomeMessage)}
                />
                {errors.welcomeMessage && (
                  <FieldError>{errors.welcomeMessage.message}</FieldError>
                )}
              </div>

              {/* Color */}
              <div className="grid grid-cols-[1fr_100px] gap-4">
                <div>
                  <Label>Primary Color</Label>
                  <input
                    {...register("primaryColor")}
                    type="text"
                    placeholder="#f59e0b"
                    className={inputCls(!!errors.primaryColor)}
                  />
                  {errors.primaryColor && (
                    <FieldError>{errors.primaryColor.message}</FieldError>
                  )}
                  <Hint>Hex format, e.g., #f59e0b</Hint>
                </div>
                <div>
                  <Label>Preview</Label>
                  <div
                    style={{ backgroundColor: watchedColor }}
                    className="w-full h-12 rounded-lg border border-surface-border"
                  />
                </div>
              </div>

              {/* Position */}
              <div>
                <Label>Position</Label>
                <select
                  {...register("position")}
                  className={`${inputCls(false)} cursor-pointer`}
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>
          </section>

          {/* ─── LLM Configuration ────────────────────────────────── */}
          <section>
            <SectionHeading>LLM Configuration</SectionHeading>

            <div className="grid grid-cols-2 gap-4">
              {/* Provider */}
              <div>
                <Label>Provider</Label>
                <select
                  {...register("llmProvider")}
                  className={`${inputCls(false)} cursor-pointer`}
                >
                  <option value="openai">OpenAI</option>
                  <option disabled value="anthropic">Anthropic</option>
                  <option disabled value="google">Google</option>
                </select>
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
                {errors.llmModel && (
                  <FieldError>{errors.llmModel.message}</FieldError>
                )}
              </div>
            </div>
          </section>

          {/* ─── Additional Settings ───────────────────────────────── */}
          <section>
            <SectionHeading>Additional Settings</SectionHeading>

            <div>
              <Label>Allowed Domains        
                <span className="ml-1.5 normal-case tracking-normal text-white/20 font-normal">
                — optional
              </span></Label>
              <input
                {...register("allowedDomains")}
                type="text"
                placeholder="example.com, app.example.com"
                className={inputCls(false)}
              />
              <Hint>
                Comma-separated domains where the widget can be embedded. Leave empty to allow all origins.
              </Hint>
            </div>
          </section>

          {/* ─── Actions ──────────────────────────────────────────── */}
          <div className="flex gap-3 pt-6 border-t border-surface-border">
            <button
              type="button"
              onClick={() => navigate("/agents")}
              className="flex-1 px-4 py-2.5 border border-surface-border rounded-lg text-white/60 hover:text-white
                         hover:border-white/20 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-400 to-orange-400 text-black
                         rounded-lg font-medium hover:shadow-lg hover:shadow-amber-400/20
                         disabled:opacity-50 transition-all"
            >
              {isSubmitting ? "Creating..." : "Create Agent"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
