// src/pages/agents/tabs/KnowledgeBase.tsx
import { useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import type { Agent, Document } from "../../../types";
import { documentsApi } from "../../../api/document";
import {
  useDocuments,
  useDeleteDocument,
  docKeys,
} from "../../../hooks/useDocuments";

type Ctx = { agent: Agent };

const STATUS: Record<
  Document["status"],
  { cls: string; icon: string; spin?: boolean }
> = {
  pending: { cls: "bg-amber-500/10 text-amber-400", icon: "ti-clock" },
  indexing: {
    cls: "bg-blue-500/10 text-blue-400",
    icon: "ti-refresh",
    spin: true,
  },
  indexed: { cls: "bg-emerald-500/10 text-emerald-400", icon: "ti-check" },
  failed: { cls: "bg-red-500/10 text-red-400", icon: "ti-alert-circle" },
};

export function KnowledgeBase() {
  const { agent } = useOutletContext<Ctx>();
  const { data: documents = [], isLoading } = useDocuments(agent.id);
  const deleteMutation = useDeleteDocument(agent.id);
  const qc = useQueryClient();

  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setUploadErr(null);

    for (const file of Array.from(files)) {
      try {
        const fileType = file.type ?? "application/octet-stream";
        // 1. Request presigned URL from NestJS
        const { uploadUrl, documentId } = await documentsApi.getUploadUrl(
          agent.id,
          {
            fileName: file.name,
            fileType,
          },
        );

        // 2. PUT file directly to S3 — backend never sees the bytes
        const res = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": fileType },
          body: file,
        });
        console.log(await res.json());
        if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);

        // 3. Confirm upload → NestJS calls FastAPI /indexing/index
        await documentsApi.confirmUpload(agent.id, documentId);
      } catch(err) {
        console.log(err);
        setUploadErr(`Failed to upload ${file.name}.`);
      }
    }

    setUploading(false);
    qc.invalidateQueries({ queryKey: docKeys.list(agent.id) });
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-white text-base font-medium">Knowledge base</h2>
          <p className="text-white/30 text-sm mt-0.5">
            Documents are chunked and vector-indexed for RAG retrieval.
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.docx"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400
                       disabled:opacity-50 text-surface text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <i className="ti ti-upload text-sm" aria-hidden="true" />
            {uploading ? "Uploading…" : "Upload files"}
          </button>
        </div>
      </div>

      {uploadErr && (
        <div
          className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20
                        text-red-400 text-sm"
        >
          {uploadErr}
        </div>
      )}

      {/* File list */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-14 bg-surface-raised border border-surface-border
                                    rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : documents.length === 0 ? (
        /* Drop zone */
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="border border-dashed border-surface-border hover:border-white/15
                     rounded-xl p-14 text-center cursor-pointer transition-colors group"
        >
          <i
            className="ti ti-cloud-upload text-2xl text-white/10 group-hover:text-white/20
                        transition-colors block mb-3"
            aria-hidden="true"
          />
          <p className="text-white/30 text-sm">
            Drop files here or click to upload
          </p>
          <p className="text-white/15 text-xs mt-1">PDF · TXT · DOCX</p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => {
            const s = STATUS[doc.status];
            return (
              <div
                key={doc.id}
                className="flex items-center gap-3 bg-surface-raised border border-surface-border
                           rounded-lg px-4 py-3"
              >
                <i
                  className="ti ti-file text-base text-white/20 shrink-0"
                  aria-hidden="true"
                />

                <div className="flex-1 min-w-0">
                  <p className="text-white/70 text-sm truncate">{doc.name}</p>
                  <p className="text-white/25 text-xs mt-0.5">
                    {doc.chunkCount > 0
                      ? `${doc.chunkCount} chunks`
                      : doc.fileType.toUpperCase()}
                  </p>
                </div>

                <span
                  className={`flex items-center gap-1.5 shrink-0 text-xs px-2.5 py-1
                                  rounded-full font-medium ${s.cls}`}
                >
                  <i
                    className={`ti ${s.icon} text-xs ${s.spin ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {doc.status}
                </span>

                <button
                  onClick={() => deleteMutation.mutate(doc.id)}
                  aria-label={`Delete ${doc.name}`}
                  className="shrink-0 p-1.5 text-white/15 hover:text-red-400
                             hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <i className="ti ti-trash text-sm" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
