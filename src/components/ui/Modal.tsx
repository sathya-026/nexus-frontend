import { Button } from "./Button";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Blocks Escape, backdrop and close button, e.g. while saving */
  locked?: boolean;
  className?: string;
}

export function Modal({ title, onClose, children, footer, locked = false, className }: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !locked) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, locked]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 font-sans backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && !locked && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "flex max-h-[90dvh] w-full max-w-md flex-col rounded-2xl border border-surface-border bg-surface shadow-(--ui-shadow) outline-none",
          className,
        )}
      >
        <header className="flex items-center justify-between border-b border-surface-border px-6 py-4">
          <h3 id={titleId} className="text-sm font-medium text-fg">{title}</h3>
          <Button variant="unstyled" size="none"
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
            className="rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-fill hover:text-fg disabled:opacity-40"
          >
            <i className="ti ti-x text-sm" aria-hidden="true" />
          </Button>
        </header>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <footer className="flex items-center justify-end gap-3 border-t border-surface-border px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
