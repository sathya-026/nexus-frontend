import { useState, useEffect } from "react";
import { getErrorMessage } from "../api/errors";

interface Props {
  itemName: string;
  itemLabel?: string;
  warning?: string;
  onConfirm: () => Promise<any>;
  onClose: () => void;
}

export function ConfirmDeleteModal({
  itemName,
  itemLabel = "item",
  warning = "This action cannot be undone.",
  onConfirm,
  onClose,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, busy]);

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch(err) {
      console.log(err)
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div className="w-full max-w-md bg-surface rounded-2xl border border-surface-border shadow-2xl flex flex-col">
        <div className="flex items-start justify-between px-6 py-4 border-b border-surface-border">
          <h3 className="text-white text-sm font-medium">Delete {itemLabel}</h3>
          <button
            onClick={onClose}
            disabled={busy}
            className="p-1.5 text-white/20 hover:text-white/60 hover:bg-white/5 rounded-lg transition-colors disabled:opacity-40"
          >
            <i className="ti ti-x text-sm" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="flex gap-3 p-4 bg-red-500/5 border border-red-500/15 rounded-xl">
            <i className="ti ti-alert-triangle text-red-400 text-base shrink-0 mt-0.5" />
            <div>
              <p className="text-white/70 text-sm font-medium">{itemName}</p>
              <p className="text-white/35 text-xs mt-1 leading-relaxed">{warning}</p>
            </div>
          </div>
          {error && (
            <p className="flex items-center gap-1.5 text-red-400 text-xs">
              <i className="ti ti-alert-circle text-xs" />
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-surface-border">
          <button
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-sm text-white/40 hover:text-white/70 disabled:opacity-40 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={busy}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
          >
            <i className={`ti ${busy ? "ti-loader-2 animate-spin" : "ti-trash"} text-sm`} />
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}