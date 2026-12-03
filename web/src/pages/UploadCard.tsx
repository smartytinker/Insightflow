import { useRef, useState, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../api";
import { ErrorNote, Section } from "../components/ui";

const MAX_MB = 4;

export function UploadCard({ onUploaded }: { onUploaded?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) return setError("Only .csv files are supported.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`That file is larger than ${MAX_MB} MB.`);
    setBusy(true);
    try {
      const result = await api.upload(file);
      onUploaded?.();
      navigate(`/datasets/${result.dataset.id}/preview`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void send(e.dataTransfer.files[0]);
  };

  return (
    <Section title="Upload a CSV">
      <ErrorNote message={error} />
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition ${
          drag ? "border-brand bg-brand/5" : "border-rule hover:border-brand/50"
        }`}
      >
        <svg viewBox="0 0 24 24" className="mb-2 size-8 text-brand" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-sm font-medium">{busy ? "Uploading and validating…" : "Drop a CSV here or choose a file"}</span>
        <span className="mt-1 text-xs text-ink-faint">UTF-8 / Windows-1252 · header row required · up to {MAX_MB} MB</span>
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          disabled={busy}
          onChange={(e) => void send(e.target.files?.[0])}
        />
      </label>
    </Section>
  );
}
