
// ─── Types ────────────────────────────────────────────────────────────────────

type WarningContext = 'tools' | 'knowledge-base';

// ─── Copy ─────────────────────────────────────────────────────────────────────

const WARNING_COPY: Record<WarningContext, { title: string; body: string }> = {
  tools: {
    title: 'Publicly accessible agent',
    body:
      'Tools added here can be invoked by any visitor who interacts with the widget, ' +
      'including unauthenticated users. Only connect tools that are safe to call ' +
      'anonymously — avoid operations that mutate sensitive data, expose internal ' +
      'APIs, or lack their own rate-limiting and input validation.',
  },
  'knowledge-base': {
    title: 'Publicly accessible agent',
    body:
      'Documents uploaded here can be retrieved by any visitor who interacts with the widget. ' +
      'Do not upload confidential, proprietary, or personally identifiable documents.',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

interface PublicAgentWarningProps {
  context: WarningContext;
  className?: string;
}

export function PublicAgentWarning({ context, className = '' }: PublicAgentWarningProps) {
  const { title, body } = WARNING_COPY[context];

  return (
    <div
      role="alert"
      className={[
        'flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" className="mt-0.5 size-4 shrink-0 text-amber-400" fill="currentColor" viewBox="0 0 16 16">
        <path d="M7.938 2.016A.13.13 0 0 1 8.002 2a.13.13 0 0 1 .063.016.15.15 0 0 1 .054.057l6.857 11.667c.036.06.035.124.002.183a.2.2 0 0 1-.054.06.1.1 0 0 1-.066.017H1.146a.1.1 0 0 1-.066-.017.2.2 0 0 1-.054-.06.18.18 0 0 1 .002-.183L7.884 2.073a.15.15 0 0 1 .054-.057m1.044-.45a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767z" />
        <path d="M7.002 12a1 1 0 1 1 2 0 1 1 0 0 1-2 0M7.1 5.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0z" />
      </svg>
      <div className="space-y-0.5">
        <p className="font-medium text-amber-300">{title}</p>
        <p className="text-amber-200/70 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}
