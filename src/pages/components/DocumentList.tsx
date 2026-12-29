// src/pages/agents/tabs/components/DocumentList.tsx
import { Button } from "../../components/ui/Button";
import { useState } from "react";
import type { Document } from "../../types";
import { DocumentActionsModal } from "./DocumentActionsModal";
import { useRole } from "../../hooks/useRole";

interface Props {
  documents: Document[];
  isLoading: boolean;
  onDelete: (id: string) => Promise<void>;
  onUpdateDescription: (id: string, description: string) => Promise<void>;
}

const STATUS: Record<Document["status"], { cls: string; icon: string; spin?: boolean }> = {
  pending: { cls: "bg-amber-500/10 text-accent-fg", icon: "ti-clock" },
  indexing: { cls: "bg-blue-500/10 text-blue-400 light:text-blue-700", icon: "ti-refresh", spin: true },
  indexed: { cls: "bg-emerald-500/10 text-success-fg", icon: "ti-check" },
  failed: { cls: "bg-red-500/10 text-danger-fg", icon: "ti-alert-circle" },
};

export function DocumentList({ documents, isLoading, onDelete, onUpdateDescription }: Props) {
  const [activeDoc, setActiveDoc] = useState<Document | null>(null);
  const { canEditDocuments } = useRole();

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-surface-raised border border-surface-border rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-surface-border p-12 text-center">
        <i className="ti ti-files text-2xl text-fg-subtle block mb-3" />
        <p className="text-fg-subtle text-sm">No documents yet</p>
        <p className="text-fg-subtle text-xs mt-1">Upload files above to get started</p>
      </div>
    );
  }

  return (
    <>
      {activeDoc && (
        <DocumentActionsModal
          doc={activeDoc}
          onClose={() => setActiveDoc(null)}
          onDelete={onDelete}
          onUpdateDescription={onUpdateDescription}
        />
      )}


      <div className="space-y-2">
        {documents.map((doc) => {
          const s = STATUS[doc.status];
          return (
            <div
              key={doc.id}
              className="flex items-start gap-3 bg-surface-raised border border-surface-border
                         rounded-lg px-4 py-3 group"
            >
              <i className="ti ti-file text-base text-fg-subtle shrink-0 mt-0.5" aria-hidden />

              <div className="flex-1 min-w-0">
                <p className="text-fg-secondary text-sm truncate">{doc.name}</p>
                {doc.description ? (
                  <p className="text-fg-muted text-xs mt-0.5 line-clamp-1">{doc.description}</p>
                ) : (
                  <p className="text-fg-subtle text-xs mt-0.5 italic">No description</p>
                )}
                <p className="text-fg-subtle text-xs mt-0.5">
                  {doc.chunkCount > 0 ? `${doc.chunkCount} chunks` : doc.fileType.toUpperCase()}
                </p>
              </div>

              <span className={`flex items-center gap-1.5 shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${s.cls}`}>
                <i className={`ti ${s.icon} text-xs ${s.spin ? "animate-spin" : ""}`} aria-hidden />
                {doc.status}
              </span>

              {/* Single entry point → modal */}
              <Button variant="unstyled" size="none"
                onClick={() => setActiveDoc(doc)}
                aria-label={`Manage ${doc.name}`}
                disabled={!canEditDocuments}
                className="shrink-0 p-1.5 text-fg-subtle hover:text-fg-secondary
                           hover:bg-tint/5 rounded-lg transition-colors
                           opacity-0 group-hover:opacity-100 cursor-pointer"
              >
                <i className="ti ti-dots-vertical text-sm" aria-hidden />
              </Button>
            </div>
          );
        })}
      </div>
    </>
  );
}