// src/pages/agents/tabs/EmbedCode.tsx
import { Button } from "../../../components/ui/Button";
import { useState }        from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery }        from "@tanstack/react-query";
import type { Agent }      from "../../../types";
import { agentsApi }       from "../../../api/agents";

type Ctx = { agent: Agent };

function CodeBlock({ code, placeholder, label }: { code: string; placeholder?: string; label: string }) {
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
        <span className="text-xs text-fg-muted font-medium">{label}</span>
        <Button variant="unstyled" size="none"
          onClick={copy}
          className="flex items-center gap-1.5 text-xs text-fg-subtle
                     hover:text-fg-secondary transition-colors"
        >
          <i className={`ti ${copied ? "ti-check text-success-fg" : "ti-copy"} text-sm`}
             aria-hidden="true" />
          {copied ? "Copied!" : "Copy"}
        </Button>
      </div>
      <pre className="p-4 text-xs text-fg-muted font-mono leading-relaxed
                      overflow-x-auto bg-app whitespace-pre-wrap break-all">
        {placeholder ?? code}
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
        <h2 className="text-fg text-base font-medium">Embed code</h2>
        <p className="text-fg-subtle text-sm mt-0.5">
          Add Nexus to any website.
        </p>
      </div>

      {data && (
        <>
          <div className="space-y-2">
            <h3 className="text-fg-muted text-xs font-medium uppercase tracking-wider">
              Script tag
            </h3>
            <p className="text-fg-subtle text-xs">
              Paste before the closing <code className="text-fg-muted">&lt;/body&gt;</code> tag.
            </p>
            <CodeBlock code={data.scriptTag} placeholder={data.scriptTagPlaceholder} label="HTML" />
          </div>

          <div className="space-y-2">
            <h3 className="text-fg-muted text-xs font-medium uppercase tracking-wider">
              React component
            </h3>
            <p className="text-fg-subtle text-xs">
              Install <code className="text-fg-muted">@nameless26/widget</code> then drop this into your app.
            </p>
            <CodeBlock code={data.reactComponent} placeholder={data.reactComponentPlaceholder} label="TSX" />
          </div>
        </>
      )}
    </div>
  );
}