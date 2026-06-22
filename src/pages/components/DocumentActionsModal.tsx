import { useState, useEffect, useRef } from "react";
import type { Document } from "../../types";
import { getErrorMessage } from "../../api/errors";

type Mode = "actions" | "edit" | "delete";

interface Props {
  doc: Document;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
  onUpdateDescription: (id: string, description: string) => Promise<void>;
}

export function DocumentActionsModal({ doc, onClose, onDelete, onUpdateDescription }: Props) {
  const [mode, setMode] = useState<Mode>("actions");
  const [description, setDescription] = useState(doc.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (mode === "edit") textareaRef.current?.focus();
  }, [mode]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await onDelete(doc.id);
      onClose();
    } catch(err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!description.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateDescription(doc.id, description.trim());
      onClose();
    } catch(err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const isDirty = description.trim() !== (doc.description ?? "").trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-surface rounded-2xl border border-surface-border shadow-2xl flex flex-col">

        {/* ── Header ── */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-surface-border">
          <div className="flex items-center gap-3 min-w-0">
            {mode !== "actions" && (
              <button
                onClick={() => { setMode("actions"); setError(null); }}
                className="p-1 text-white/30 hover:text-white/70 hover:bg-white/5
                           rounded-lg transition-colors shrink-0 -ml-1"
              >
                <i className="ti ti-arrow-left text-sm" />
              </button>
            )}
            <div className="min-w-0">
              <h3 className="text-white text-sm font-medium truncate">
                {mode === "edit" && "Edit description"}
                {mode === "delete" && "Delete document"}
                {mode === "actions" && doc.name}
              </h3>
              {mode === "actions" && (
                <p className="text-white/25 text-xs mt-0.5 truncate">
                  {doc.fileType.toUpperCase()}
                  {doc.chunkCount > 0 && ` · ${doc.chunkCount} chunks`}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/20 hover:text-white/60 hover:bg-white/5
                       rounded-lg transition-colors shrink-0 ml-3"
          >
            <i className="ti ti-x text-sm" />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="px-6 py-5">

          {/* Actions menu */}
          {mode === "actions" && (
            <div className="space-y-2">
              <ActionRow
                icon="ti-pencil"
                label="Edit description"
                sublabel={doc.description ? doc.description : "No description yet"}
                onClick={() => setMode("edit")}
              />
              <ActionRow
                icon="ti-trash"
                label="Delete document"
                sublabel="Permanently removes file and all indexed chunks"
                onClick={() => setMode("delete")}
                destructive
              />
            </div>
          )}

          {/* Edit mode */}
          {mode === "edit" && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-white/40 text-xs mb-1.5 block">Description</span>
                <textarea
                  ref={textareaRef}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this document about?"
                  className="w-full bg-surface-raised border border-surface-border rounded-lg
                             px-3 py-2.5 text-sm text-white/80 placeholder:text-white/20
                             focus:outline-none focus:border-amber-500/50 resize-none transition-colors"
                />
              </label>
              {error && <ErrorNote message={error} />}
            </div>
          )}

          {/* Delete confirmation */}
          {mode === "delete" && (
            <div className="space-y-4">
              <div className="flex gap-3 p-4 bg-red-500/5 border border-red-500/15 rounded-xl">
                <i className="ti ti-alert-triangle text-red-400 text-base shrink-0 mt-0.5" />
                <div>
                  <p className="text-white/70 text-sm font-medium">{doc.name}</p>
                  <p className="text-white/35 text-xs mt-1 leading-relaxed">
                    This will permanently delete the file and all{" "}
                    {doc.chunkCount > 0 ? `${doc.chunkCount} indexed chunks` : "indexed data"}.
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              {error && <ErrorNote message={error} />}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        {mode !== "actions" && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-surface-border">
            <button
              onClick={() => { setMode("actions"); setError(null); }}
              disabled={busy}
              className="px-4 py-2 text-sm text-white/40 hover:text-white/70 disabled:opacity-40 transition-colors"
            >
              Cancel
            </button>

            {mode === "edit" && (
              <button
                onClick={handleSave}
                disabled={busy || !isDirty || !description.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                           disabled:opacity-40 disabled:cursor-not-allowed text-surface
                           text-sm font-medium rounded-lg transition-colors"
              >
                <i className={`ti ${busy ? "ti-loader-2 animate-spin" : "ti-check"} text-sm`} />
                {busy ? "Saving…" : "Save changes"}
              </button>
            )}

            {mode === "delete" && (
              <button
                onClick={handleDelete}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-400
                           disabled:opacity-40 disabled:cursor-not-allowed text-white
                           text-sm font-medium rounded-lg transition-colors"
              >
                <i className={`ti ${busy ? "ti-loader-2 animate-spin" : "ti-trash"} text-sm`} />
                {busy ? "Deleting…" : "Delete"}
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

/* ── Small helpers ── */

function ActionRow({
  icon, label, sublabel, onClick, destructive = false,
}: {
  icon: string;
  label: string;
  sublabel: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors text-left
        ${destructive
          ? "border-red-500/10 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/20"
          : "border-surface-border bg-surface-raised hover:bg-white/5"
        }`}
    >
      <i className={`ti ${icon} text-base shrink-0 ${destructive ? "text-red-400" : "text-white/30"}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${destructive ? "text-red-400" : "text-white/70"}`}>
          {label}
        </p>
        <p className="text-white/25 text-xs mt-0.5 truncate">{sublabel}</p>
      </div>
      <i className="ti ti-chevron-right text-xs text-white/15 shrink-0" />
    </button>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p className="flex items-center gap-1.5 text-red-400 text-xs">
      <i className="ti ti-alert-circle text-xs" />
      {message}
    </p>
  );
}