import { useRef, useState } from "react";

interface Props {
  uploading: boolean;
  onFiles: (files: FileList) => void;
}

export function UploadZone({ uploading, onFiles }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
      }}
      onClick={() => !uploading && inputRef.current?.click()}
      className={`relative rounded-xl border-2 border-dashed transition-colors cursor-pointer p-10 text-center
        ${dragging
          ? "border-amber-500/50 bg-amber-500/5"
          : "border-surface-border hover:border-white/15 hover:bg-white/[0.02]"
        }
        ${uploading ? "pointer-events-none opacity-60" : ""}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.docx"
        multiple
        className="hidden"
        onChange={(e) => e.target.files?.length && onFiles(e.target.files)}
      />

      {uploading ? (
        <>
          <i className="ti ti-loader-2 text-2xl text-amber-400 animate-spin block mb-3" />
          <p className="text-white/40 text-sm">Uploading…</p>
        </>
      ) : (
        <>
          <i className={`ti ti-cloud-upload text-2xl block mb-3 transition-colors ${dragging ? "text-amber-400" : "text-white/15"}`} />
          <p className="text-white/40 text-sm">Drop files here or click to upload</p>
          <p className="text-white/20 text-xs mt-1">PDF · TXT · DOCX</p>
        </>
      )}
    </div>
  );
}