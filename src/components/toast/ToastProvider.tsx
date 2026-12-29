import { Button } from "../ui/Button";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import './toast.css';

/* ─── Types ──────────────────────────────────────────────────────────────── */

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  /** Duration in ms. 0 = persistent (no auto-dismiss). Default: 4000 */
  duration: number;
}

interface ToastContextValue {
  add: (toast: Omit<ToastItem, 'id'>) => string;
  remove: (id: string) => void;
}

/* ─── Context ────────────────────────────────────────────────────────────── */

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToastContext(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToastContext must be used inside <ToastProvider>');
  return ctx;
}

/* ─── Icons ──────────────────────────────────────────────────────────────── */

const ICONS: Record<ToastVariant, React.ReactNode> = {
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  warning: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

/* ─── Design tokens per variant ──────────────────────────────────────────── */

// Colours live in src/theme/tokens.css so each theme gets its own shade
function variantTokens(variant: ToastVariant): { bg: string; border: string; icon: string; bar: string } {
  const color = `var(--ui-toast-${variant})`;
  return {
    bg: `linear-gradient(135deg, color-mix(in srgb, ${color} 10%, transparent), var(--toast-base))`,
    border: `color-mix(in srgb, ${color} 30%, transparent)`,
    icon: color,
    bar: color,
  };
}

/* ─── Single toast item ──────────────────────────────────────────────────── */

interface ToastItemProps {
  toast: ToastItem;
  onRemove: (id: string) => void;
}

function ToastItemComponent({ toast, onRemove }: ToastItemProps) {
  const [exiting, setExiting] = useState(false);
  const tokens = variantTokens(toast.variant);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Triggers the exit animation, then removes from state after it finishes.
   * Safe to call multiple times — guarded by the `exiting` flag.
   */
  const dismiss = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onRemove(toast.id), 320);
  }, [exiting, onRemove, toast.id]);

  useEffect(() => {
    if (toast.duration > 0) {
      timerRef.current = setTimeout(dismiss, toast.duration);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.duration, dismiss]);

  return (
    <div
      className={`toast-item ${exiting ? 'toast-item--exit' : 'toast-item--enter'}`}
      style={{ background: tokens.bg, borderColor: tokens.border }}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="toast-icon" style={{ color: tokens.icon }}>
        {ICONS[toast.variant]}
      </div>

      <div className="toast-content">
        <p className="toast-title">{toast.title}</p>
        {toast.description && (
          <p className="toast-description">{toast.description}</p>
        )}
      </div>

      <Button variant="unstyled" size="none"
        className="toast-close"
        onClick={dismiss}
        aria-label="Dismiss notification"
        type="button"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </Button>

      {/* Progress bar that shrinks over the toast's lifetime */}
      {toast.duration > 0 && (
        <div
          className="toast-progress"
          style={{ backgroundColor: tokens.bar, animationDuration: `${toast.duration}ms` }}
        />
      )}
    </div>
  );
}

/* ─── Provider ───────────────────────────────────────────────────────────── */

let _counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const add = useCallback((toast: Omit<ToastItem, 'id'>): string => {
    const id = `toast-${++_counter}`;
    setToasts((prev) => {
      const next = [...prev, { ...toast, id }];
      // Cap at 5 — oldest are dropped silently
      return next.length > 5 ? next.slice(next.length - 5) : next;
    });
    return id;
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ add, remove }}>
      {children}
      <div className="toast-container" aria-label="Notifications" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItemComponent key={toast.id} toast={toast} onRemove={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
