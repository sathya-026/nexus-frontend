import { Button } from "../../components/ui/Button";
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-surface rounded-2xl border border-surface-border shadow-2xl flex flex-col">

        {/* ── Header ── */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-surface-border">
          <div className="flex items-center gap-3 min-w-0">
            {mode !== "actions" && (
              <Button variant="unstyled" size="none"
                onClick={() => { setMode("actions"); setError(null); }}
                className="p-1 text-fg-subtle hover:text-fg-secondary hover:bg-tint/5
                           rounded-lg transition-colors shrink-0 -ml-1"
              >
                <i className="ti ti-arrow-left text-sm" />
              </Button>
            )}
            <div className="min-w-0">
              <h3 className="text-fg text-sm font-medium truncate">
                {mode === "edit" && "Edit description"}
                {mode === "delete" && "Delete document"}
                {mode === "actions" && doc.name}
              </h3>
              {mode === "actions" && (
                <p className="text-fg-subtle text-xs mt-0.5 truncate">
                  {doc.fileType.toUpperCase()}
                  {doc.chunkCount > 0 && ` · ${doc.chunkCount} chunks`}
                </p>
              )}
            </div>
          </div>
          <Button variant="unstyled" size="none"
            onClick={onClose}
            className="p-1.5 text-fg-subtle hover:text-fg-secondary hover:bg-tint/5
                       rounded-lg transition-colors shrink-0 ml-3"
          >
            <i className="ti ti-x text-sm" />
          </Button>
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
                <span className="text-fg-muted text-xs mb-1.5 block">Description</span>
                <textarea
                  ref={textareaRef}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this document about?"
                  className="w-full bg-surface-raised border border-surface-border rounded-lg
                             px-3 py-2.5 text-sm text-fg placeholder:text-fg-subtle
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
                <i className="ti ti-alert-triangle text-danger-fg text-base shrink-0 mt-0.5" />
                <div>
                  <p className="text-fg-secondary text-sm font-medium">{doc.name}</p>
                  <p className="text-fg-muted text-xs mt-1 leading-relaxed">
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
            <Button variant="unstyled" size="none"
              onClick={() => { setMode("actions"); setError(null); }}
              disabled={busy}
              className="px-4 py-2 text-sm text-fg-muted hover:text-fg-secondary disabled:opacity-40 transition-colors"
            >
              Cancel
            </Button>

            {mode === "edit" && (
              <Button variant="unstyled" size="none"
                onClick={handleSave}
                disabled={busy || !isDirty || !description.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                           disabled:opacity-40 disabled:cursor-not-allowed text-on-accent
                           text-sm font-medium rounded-lg transition-colors"
              >
                <i className={`ti ${busy ? "ti-loader-2 animate-spin" : "ti-check"} text-sm`} />
                {busy ? "Saving…" : "Save changes"}
              </Button>
            )}

            {mode === "delete" && (
              <Button variant="unstyled" size="none"
                onClick={handleDelete}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-400
                           disabled:opacity-40 disabled:cursor-not-allowed text-fg
                           text-sm font-medium rounded-lg transition-colors"
              >
                <i className={`ti ${busy ? "ti-loader-2 animate-spin" : "ti-trash"} text-sm`} />
                {busy ? "Deleting…" : "Delete"}
              </Button>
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
    <Button variant="unstyled" size="none"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors text-left
        ${destructive
          ? "border-red-500/10 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/20"
          : "border-surface-border bg-surface-raised hover:bg-tint/5"
        }`}
    >
      <i className={`ti ${icon} text-base shrink-0 ${destructive ? "text-danger-fg" : "text-fg-subtle"}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${destructive ? "text-danger-fg" : "text-fg-secondary"}`}>
          {label}
        </p>
        <p className="text-fg-subtle text-xs mt-0.5 truncate">{sublabel}</p>
      </div>
      <i className="ti ti-chevron-right text-xs text-fg-subtle shrink-0" />
    </Button>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p className="flex items-center gap-1.5 text-danger-fg text-xs">
      <i className="ti ti-alert-circle text-xs" />
      {message}
    </p>
  );
}