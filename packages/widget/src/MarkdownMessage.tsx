import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useRef, useState, type ReactNode } from "react";

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState<boolean>(false);
  const ref = useRef<HTMLPreElement>(null);

  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(ref.current?.innerText ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="nx-code">
      <button type="button" className="nx-copy" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}

const components: Components = {
  // Only fenced blocks get <pre>. Inline code is styled by CSS.
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  a: ({ children }) => <span className="nx-link">{children}</span>,
  table: ({ children }) => (
    <div className="nx-table">
      <table>{children}</table>
    </div>
  ),
};

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="nx-md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}