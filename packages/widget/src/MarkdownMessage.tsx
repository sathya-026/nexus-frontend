import ReactMarkdown from "react-markdown";
import { useState, useRef } from "react";


function CodeBlock({ children }: { children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLPreElement>(null);

  const copy = () => {
    navigator.clipboard.writeText(ref.current?.innerText ?? "").then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div style={{ position: "relative", margin: "0.6em 0" }}>
      <pre
        ref={ref}
      // style={{
      //   background: "var(--nx-surface)",
      //   border: "1px solid var(--nx-border)",
      //   borderRadius: 10,
      //   padding: "1em",
      //   paddingRight: "3.5em",
      //   overflowX: "auto",
      //   fontSize: "0.82em",
      //   fontFamily: "monospace",
      //   margin: 0,
      //   lineHeight: 1.6,
      // }}
      >
        {children}
      </pre>
      <button
      className="hover:bg-[#ffffff] rounded-full"
        onClick={copy}
        style={{
          position: "absolute",
          top: 1, right: 1,
          padding: "8px",
          fontSize: "0.72em",
          color: "var(--nx-text-muted)",
          cursor: "pointer",
          transition: "color 0.15s",
        }}
      >
        {copied ? <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0" />
        </svg> : <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path fillRule="evenodd" d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1z" />
        </svg>}
      </button>
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      components={{
        // Paragraphs — spacing between blocks
        p: ({ children }) => (
          <p style={{ margin: "0 0 0.5em", lineHeight: 1.6 }}>{children}</p>
        ),

        // Bullet + numbered lists
        ul: ({ children }) => (
          <ul style={{ margin: "0.25em 0 0.5em", paddingLeft: "1.25em" }}>{children}</ul>
        ),
        ol: ({ children }) => (
          <ol style={{ margin: "0.25em 0 0.5em", paddingLeft: "1.25em" }}>{children}</ol>
        ),
        li: ({ children }) => (
          <li style={{ margin: "0.2em 0", lineHeight: 1.5 }}>{children}</li>
        ),

        // Bold / italic
        strong: ({ children }) => (
          <strong style={{ fontWeight: 600, color: "var(--nx-text)" }}>{children}</strong>
        ),
        em: ({ children }) => (
          <em style={{ opacity: 0.85 }}>{children}</em>
        ),

        // Inline code
        code: ({ children }) => (
          <CodeBlock>
            {children}
          </CodeBlock>
        ),

        // Code block
        pre: ({ children }) => (
          <pre style={{
            background: "var(--nx-surface)",
            border: "1px solid var(--nx-border)",
            borderRadius: 8,
            padding: "0.75em 1em",
            overflowX: "auto",
            fontSize: "0.82em",
            fontFamily: "monospace",
            margin: "0.5em 0",
          }}>
            {children}
          </pre>
        ),

        // Horizontal rule
        hr: () => (
          <hr style={{ border: "none", borderTop: "1px solid var(--nx-border)", margin: "0.75em 0" }} />
        ),

        // Strip <a> hrefs — widget shouldn't navigate away
        a: ({ children }) => (
          <span style={{ textDecoration: "underline", opacity: 0.8 }}>{children}</span>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}