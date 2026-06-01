import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { Agent } from "../../../types";
import { documentsApi } from "../../../api/document";
import { useDocuments, useDeleteDocument, docKeys, useUpdateDocument } from "../../../hooks/useDocuments";
import { UploadZone } from "../../components/UploadZone";
import { DocumentList } from "../../components/DocumentList";
import { UploadModal } from "../../../components/UploadModal";

type Ctx = { agent: Agent };

export function KnowledgeBase() {
  const { agent } = useOutletContext<Ctx>();
  const { data: documents = [], isLoading } = useDocuments(agent.id);
  const deleteMutation = useDeleteDocument(agent.id);
  const updateMutation = useUpdateDocument(agent.id)
  const qc = useQueryClient();

  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null); // null = modal closed
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const openModal = (files: FileList) =>
    setPendingFiles(Array.from(files));

  const handleCancel = () => setPendingFiles(null);

  const handleConfirm = async (items: { file: File; description: string }[]) => {
    setPendingFiles(null); // close modal immediately
    setUploading(true);
    setErrors([]);

    const errs: string[] = [];

    for (const { file, description } of items) {
      try {
        const fileType = file.type || "application/octet-stream";

        const { uploadUrl, documentId } = await documentsApi.getUploadUrl(agent.id, {
          fileName: file.name,
          fileType,
        });

        const res = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": fileType },
          body: file,
        });

        if (!res.ok) throw new Error(`S3 ${res.status}`);

        await documentsApi.confirmUpload(agent.id, { documentId, description});
      } catch (err) {
        errs.push(`${file.name}: ${err instanceof Error ? err.message : "Upload failed"}`);
      }
    }

    setErrors(errs);
    setUploading(false);

    // Only invalidate if at least one succeeded
    if (errs.length < items.length) {
      qc.invalidateQueries({ queryKey: docKeys.list(agent.id) });
    }
  };

  const handleDelete = async (id: string) => {
    deleteMutation.mutateAsync(id);
  }

  const handleUpdateDescription = async (id: string, description: string) => { 
    updateMutation.mutateAsync({ documentId: id, data: { description } });
  };

  return (
    <>
      {/* Modal — rendered outside layout flow */}
      {pendingFiles && (
        <UploadModal
          files={pendingFiles}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      <div className="max-w-2xl space-y-8">

        {/* ── Section 1: Upload ── */}
        <section>
          <h2 className="text-white text-sm font-medium mb-1">Upload documents</h2>
          <p className="text-white/30 text-xs mb-4">
            PDF, TXT, and DOCX files are chunked and vector-indexed for RAG retrieval.
          </p>
          <UploadZone uploading={uploading} onFiles={openModal} />

          {/* Per-file errors */}
          {errors.length > 0 && (
            <div className="mt-3 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 space-y-1">
              {errors.map((e, i) => (
                <p key={i} className="text-red-400 text-xs">{e}</p>
              ))}
            </div>
          )}
        </section>

        {/* Divider */}
        <div className="border-t border-surface-border" />

        {/* ── Section 2: Document list ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-white text-sm font-medium">Indexed documents</h2>
              <p className="text-white/30 text-xs mt-0.5">
                {documents.length} {documents.length === 1 ? "document" : "documents"} in knowledge base
              </p>
            </div>
          </div>
          <DocumentList
            documents={documents}
            isLoading={isLoading}
            onDelete={handleDelete}
            onUpdateDescription={handleUpdateDescription}
          />
        </section>

      </div>
    </>
  );
}