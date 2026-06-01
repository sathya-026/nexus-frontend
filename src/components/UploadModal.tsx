// src/components/UploadModal.tsx
import { useEffect, useRef, useState } from "react";

interface PendingFile {
  file: File;
  description: string;
}

interface Props {
  files: File[];
  onConfirm: (pending: PendingFile[]) => void;
  onCancel: () => void;
}

export function UploadModal({ files, onConfirm, onCancel }: Props) {
  const [items, setItems] = useState<PendingFile[]>(
    files.map((file) => ({ file, description: "" }))
  );
  const firstRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const setDesc = (i: number, value: string) =>
    setItems((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, description: value } : item))
    );

  const allFilled = items.every((i) => i.description.trim().length > 0);

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      {/* Panel */}
      <div className="w-full max-w-lg bg-surface rounded-2xl border border-surface-border shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border shrink-0">
          <div>
            <h3 className="text-white font-medium">Describe your files</h3>
            <p className="text-white/30 text-xs mt-0.5">
              Descriptions improve retrieval accuracy
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-white/20 hover:text-white/60 hover:bg-white/5 rounded-lg transition-colors"
          >
            <i className="ti ti-x text-sm" />
          </button>
        </div>

        {/* File list — scrollable */}
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          {items.map((item, i) => (
            <div key={i} className="space-y-2">
              {/* File chip */}
              <div className="flex items-center gap-2">
                <i className="ti ti-file text-white/20 text-sm shrink-0" />
                <span className="text-white/60 text-sm truncate">{item.file.name}</span>
                <span className="ml-auto text-white/20 text-xs shrink-0">
                  {(item.file.size / 1024).toFixed(0)} KB
                </span>
              </div>

              {/* Description input */}
              <textarea
                ref={i === 0 ? firstRef : undefined}
                rows={2}
                placeholder="What is this document about? (required)"
                value={item.description}
                onChange={(e) => setDesc(i, e.target.value)}
                className="w-full bg-surface-raised border border-surface-border rounded-lg
                           px-3 py-2 text-sm text-white/80 placeholder:text-white/20
                           focus:outline-none focus:border-amber-500/50 resize-none transition-colors"
              />

              {/* Divider between files */}
              {i < items.length - 1 && (
                <div className="border-b border-surface-border pt-2" />
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-surface-border shrink-0">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-white/40 hover:text-white/70 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(items)}
            disabled={!allFilled}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                       disabled:opacity-40 disabled:cursor-not-allowed text-surface text-sm
                       font-medium rounded-lg transition-colors"
          >
            <i className="ti ti-upload text-sm" />
            Upload {items.length} {items.length === 1 ? "file" : "files"}
          </button>
        </div>
      </div>
    </div>
  );
}