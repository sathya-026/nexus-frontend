import { useCallback } from 'react';
import { useToastContext, type ToastVariant } from '../components/toast/ToastProvider';

export interface ToastOptions {
  /** Optional subtitle beneath the title */
  description?: string;
  /**
   * How long the toast lives in ms.
   * @default 4000
   * Set to 0 for a persistent toast that must be dismissed manually.
   */
  duration?: number;
}

export interface UseToastReturn {
  /** Green ✓ — agent created, file indexed, settings saved, etc. */
  success: (title: string, options?: ToastOptions) => string;
  /** Red ✗ — API errors, failed uploads, auth failures, etc. */
  error: (title: string, options?: ToastOptions) => string;
  /** Amber ⚠ — rate limits, deprecated configs, partial failures, etc. */
  warning: (title: string, options?: ToastOptions) => string;
  /** Blue ℹ — background tasks started, indexing queued, etc. */
  info: (title: string, options?: ToastOptions) => string;
  /**
   * Imperatively dismiss a toast by the ID returned from any of the above.
   * Useful for "undo" patterns or long-running background task feedback.
   */
  dismiss: (id: string) => void;
}

const DEFAULT_DURATION = 4_000;

export function useToast(): UseToastReturn {
  const { add, remove } = useToastContext();

  const show = useCallback(
    (variant: ToastVariant, title: string, options: ToastOptions = {}): string =>
      add({
        variant,
        title,
        description: options.description,
        duration: options.duration ?? DEFAULT_DURATION,
      }),
    [add],
  );

  return {
    success: (title, opts) => show('success', title, opts),
    error:   (title, opts) => show('error',   title, opts),
    warning: (title, opts) => show('warning', title, opts),
    info:    (title, opts) => show('info',    title, opts),
    dismiss: remove,
  };
}
