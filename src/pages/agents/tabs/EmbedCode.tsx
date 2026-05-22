// src/pages/agents/tabs/EmbedCode.tsx
import { useState }        from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery }        from "@tanstack/react-query";
import type { Agent }      from "../../../types";
import { agentsApi }       from "../../../api/agents";

type Ctx = { agent: Agent };

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-surface-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5
                      bg-surface-raised border-b border-surface-border">
        <span className="text-xs text-white/35 font-medium">{label}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-xs text-white/30
                     hover:text-white/60 transition-colors"
        >
          <i className={`ti ${copied ? "ti-check text-emerald-400" : "ti-copy"} text-sm`}
             aria-hidden="true" />
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="p-4 text-xs text-white/50 font-mono leading-relaxed
                      overflow-x-auto bg-[#080810] whitespace-pre-wrap break-all">
        {code}
      </pre>
    </div>
  );
}

export function EmbedCode() {
  const { agent } = useOutletContext<Ctx>();

  const { data, isLoading } = useQuery({
    queryKey: ["embed", agent.id],
    queryFn:  () => agentsApi.getEmbedCode(agent.id),
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl space-y-3 animate-pulse">
        <div className="h-32 bg-surface-raised border border-surface-border rounded-xl" />
        <div className="h-32 bg-surface-raised border border-surface-border rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h2 className="text-white text-base font-medium">Embed code</h2>
        <p className="text-white/30 text-sm mt-0.5">
          Add Nexus to any website. Your API key is included in the snippet.
        </p>
      </div>

      {/* API key reminder */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg
                      bg-amber-500/5 border border-amber-500/15">
        <i className="ti ti-lock text-amber-400/60 text-sm mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-amber-400/70 text-xs leading-relaxed">
          Keep your API key private. Restrict usage to your domains using the
          allowed domains setting to prevent unauthorised requests.
        </p>
      </div>

      {data && (
        <>
          <div className="space-y-2">
            <h3 className="text-white/50 text-xs font-medium uppercase tracking-wider">
              Script tag
            </h3>
            <p className="text-white/25 text-xs">
              Paste before the closing <code className="text-white/40">&lt;/body&gt;</code> tag.
            </p>
            <CodeBlock code={data.scriptTag} label="HTML" />
          </div>

          <div className="space-y-2">
            <h3 className="text-white/50 text-xs font-medium uppercase tracking-wider">
              React component
            </h3>
            <p className="text-white/25 text-xs">
              Install <code className="text-white/40">@nexus/widget</code> then drop this into your app.
            </p>
            <CodeBlock code={data.reactComponent} label="TSX" />
          </div>
        </>
      )}
    </div>
  );
}