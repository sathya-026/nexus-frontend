// src/pages/agents/AgentCreate.tsx
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateAgent } from "../../hooks/useAgents";

// ── Schema ──────────────────────────────────────────────────────────────────

const schema = z.object({
  name: z.string().min(2, "At least 2 characters").max(60),
  systemPrompt: z.string().min(10, "At least 10 characters"),
  welcomeMessage: z.string().min(1, "Required"),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Enter a valid hex colour e.g. #f59e0b"),
  position: z.enum(["bottom-right", "bottom-left"]),
  allowedDomains: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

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
          ${
            err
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

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      primaryColor: "#f59e0b",
      position: "bottom-right",
      welcomeMessage: "Hi! How can I help you today?",
    },
  });

  const watchedColor = watch("primaryColor");

  const onSubmit = async (data: FormValues) => {
    const agent = await createAgent.mutateAsync({
      name: data.name,
      systemPrompt: data.systemPrompt,
      allowedDomains: data.allowedDomains ?? "",
      widgetConfig: {
        primaryColor: data.primaryColor,
        position: data.position,
        welcomeMessage: data.welcomeMessage,
      },
    });
    navigate(`/agents/${agent.id}/knowledge`);
  };

  return (
    <div className="max-w-[640px] mx-auto px-8 py-10">
      {/* Back */}
      <button
        onClick={() => navigate("/agents")}
        className="flex items-center gap-2 text-white/25 hover:text-white/55
                   text-sm mb-8 transition-colors"
      >
        <i className="ti ti-arrow-left text-sm" aria-hidden="true" />
        Agents
      </button>

      <div className="mb-10">
        <h1 className="text-white font-medium text-xl">New agent</h1>
        <p className="text-white/30 text-sm mt-1">
          Configure identity, widget appearance, and security settings.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-10">
        {/* ── Identity ───────────────────────────────────────────── */}
        <section>
          <SectionHeading>Identity</SectionHeading>
          <div className="space-y-5">
            <div>
              <Label>Agent name</Label>
              <input
                {...register("name")}
                placeholder="Support Agent, Sales Bot…"
                className={inputCls(!!errors.name)}
              />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </div>

            <div>
              <Label>System prompt</Label>
              <Hint>
                Defines the agent's persona and boundaries. Be specific.
              </Hint>
              <textarea
                {...register("systemPrompt")}
                rows={6}
                placeholder={`You are a helpful support agent for Acme Inc. Answer questions about our products and services clearly and professionally. If you don't know the answer, say so — don't make things up.`}
                className={`${inputCls(!!errors.systemPrompt)} resize-none mt-2`}
              />
              {errors.systemPrompt && (
                <FieldError>{errors.systemPrompt.message}</FieldError>
              )}
            </div>
          </div>
        </section>

        <div className="border-t border-surface-border" />

        {/* ── Widget ─────────────────────────────────────────────── */}
        <section>
          <SectionHeading>Widget appearance</SectionHeading>
          <div className="space-y-5">
            <div>
              <Label>Welcome message</Label>
              <input
                {...register("welcomeMessage")}
                placeholder="Hi! How can I help you today?"
                className={inputCls(!!errors.welcomeMessage)}
              />
              {errors.welcomeMessage && (
                <FieldError>{errors.welcomeMessage.message}</FieldError>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Colour */}
              <div>
                <Label>Accent colour</Label>
                <div
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 border
                                 bg-[#0c0c18] transition-colors border-surface-border`}
                >
                  {/*
                    Single colour input — the hex text is shown next to the swatch.
                    We register the hidden text version and use the color input
                    onChange to keep them in sync via setValue.
                  */}
                  <input
                    {...register("primaryColor")}
                    type="color"
                    className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <span className="text-sm text-white/40 font-mono">
                    {watchedColor}
                  </span>
                </div>
                {errors.primaryColor && (
                  <FieldError>{errors.primaryColor.message}</FieldError>
                )}
              </div>

              {/* Position */}
              <div>
                <Label>Widget position</Label>
                <select
                  {...register("position")}
                  className={`${inputCls(false)} cursor-pointer`}
                >
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-surface-border" />

        {/* ── Security ───────────────────────────────────────────── */}
        <section>
          <SectionHeading>Security</SectionHeading>
          <div>
            <Label>
              Allowed domains
              <span className="ml-1.5 normal-case tracking-normal text-white/20 font-normal">
                — optional
              </span>
            </Label>
            <input
              {...register("allowedDomains")}
              placeholder="acme.com, app.acme.com"
              className={inputCls(false)}
            />
            <Hint>
              Comma-separated hostnames. Leave empty to allow all origins
              (recommended during development only).
            </Hint>
          </div>
        </section>

        {/* Server error */}
        {createAgent.isError && (
          <div
            className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                          text-red-400 text-sm"
          >
            {(createAgent.error as any)?.response?.data?.message ??
              "Failed to create agent. Please try again."}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate("/agents")}
            className="px-5 py-2.5 text-sm text-white/35 hover:text-white/60
                       hover:bg-white/5 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40
                       text-surface text-sm font-medium rounded-lg transition-colors
                       disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating…" : "Create agent →"}
          </button>
        </div>
      </form>
    </div>
  );
}
