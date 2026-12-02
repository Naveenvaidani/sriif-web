"use client";

// One set of building blocks for every upload in the portal: upload, view, download, verify.
import { Check, Download, Eye, FileUp, X } from "lucide-react";
import { useState } from "react";
import { API } from "@/lib/store";
import type { FileRef, Review } from "@/lib/types";
import { Badge, Button, cx, Modal, readFile } from "./ui";

export const DOC_ACCEPT = ".pdf,.png,.jpg,.jpeg,.docx,.pptx,.xlsx,.csv";
const MAX = 10 * 1024 * 1024;

/** URL to open a stored file (server) or the in-browser copy (static demo). */
export const fileUrl = (f: FileRef, download = false) =>
  !f.fileId ? "" : f.fileId.startsWith("data:") ? f.fileId : `/api/files/${f.fileId}${download ? "?download=1" : ""}`;

/** Upload to the server; in the static demo keep a data URL instead. startupId: owner when an admin uploads. */
export async function uploadFile(file: File, startupId?: string): Promise<FileRef> {
  if (file.size > MAX) throw new Error("File must be under 10 MB.");
  if (!API) {
    if (file.size > 1_500_000) throw new Error("In this demo, files must be under 1.5 MB.");
    return { fileId: await readFile(file), name: file.name };
  }
  const fd = new FormData();
  fd.append("file", file);
  if (startupId) fd.append("startupId", startupId);
  const r = await fetch("/api/files", { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Upload failed.");
  return { fileId: j.id, name: j.name };
}

/** Pick-and-upload button. Calls onUploaded once the file is stored. */
export function FileUpload({ label = "Upload", accept = DOC_ACCEPT, startupId, onUploaded, className }: {
  label?: string; accept?: string; startupId?: string; onUploaded: (f: FileRef) => void; className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span className={cx("inline-flex flex-col", className)}>
      <label className={cx("inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50", busy && "pointer-events-none opacity-60")}>
        <FileUp size={15} aria-hidden />{busy ? "Uploading…" : label}
        <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true); setErr("");
          try { onUploaded(await uploadFile(f, startupId)); } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); } finally { setBusy(false); }
        }} />
      </label>
      {err && <span className="mt-1 text-xs text-red-700" role="alert">{err}</span>}
    </span>
  );
}

/** View (in a modal) and Download buttons for a stored file. Older name-only records say so. */
export function FileActions({ file, compact }: { file: FileRef; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!file.fileId) return <span className="text-xs text-slate-500" title="Uploaded before files were stored. Ask for a re-upload.">No copy stored</span>;
  const url = fileUrl(file);
  const lower = file.name.toLowerCase();
  const isImg = /\.(png|jpe?g)$/.test(lower) || url.startsWith("data:image");
  const isPdf = lower.endsWith(".pdf") || url.startsWith("data:application/pdf");
  return (
    <span className="inline-flex items-center gap-1">
      {(isImg || isPdf) && <Button size="sm" variant="outline" className="min-h-10" onClick={() => setOpen(true)} aria-label={`View ${file.name}`}><Eye size={15} aria-hidden />{!compact && "View"}</Button>}
      <a href={fileUrl(file, true)} download={file.name} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" aria-label={`Download ${file.name}`}><Download size={15} aria-hidden />{!compact && "Download"}</a>
      <Modal open={open} onClose={() => setOpen(false)} title={file.name} wide>
        {isImg
          // eslint-disable-next-line @next/next/no-img-element -- private file, not optimisable
          ? <img src={url} alt={file.name} className="mx-auto max-h-[75dvh] w-auto rounded-lg object-contain" />
          : <iframe src={url} title={file.name} className="h-[75dvh] w-full rounded-lg border border-slate-200" />}
      </Modal>
    </span>
  );
}

/** Verify / Reject (with a reason) for any reviewed upload. */
export function VerifyActions({ review, onSet }: { review: Review; onSet: (status: "Verified" | "Rejected", note: string) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  if (rejecting) return (
    <form className="flex flex-wrap items-center gap-1" onSubmit={(e) => { e.preventDefault(); onSet("Rejected", note.trim()); setRejecting(false); setNote(""); }}>
      <input className="field min-h-10 w-52 py-1 text-sm" required autoFocus placeholder="Reason (shown to startup)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Reason for rejecting" />
      <Button size="sm" variant="danger" type="submit" className="min-h-10">Reject</Button>
      <Button size="sm" variant="ghost" type="button" className="min-h-10" onClick={() => setRejecting(false)}>Cancel</Button>
    </form>
  );
  return (
    <span className="inline-flex items-center gap-1">
      {review.status !== "Verified" && <Button size="sm" className="min-h-10" onClick={() => onSet("Verified", "")}><Check size={15} aria-hidden />Verify</Button>}
      {review.status !== "Rejected" && <Button size="sm" variant="outline" className="min-h-10" onClick={() => setRejecting(true)}><X size={15} aria-hidden />Reject</Button>}
    </span>
  );
}

/** Status chip plus who verified it and any rejection reason. */
export function ReviewBadge({ review }: { review: Review }) {
  if (!review.status) return null;
  return (
    <span className="inline-flex flex-col items-start">
      <Badge tone={review.status === "Verified" ? "green" : review.status === "Rejected" ? "red" : "amber"}>{review.status}</Badge>
      {(review.verifiedBy || review.note) && <span className="mt-0.5 text-[11px] text-slate-500">{review.status === "Rejected" && review.note ? `Reason: ${review.note}` : review.verifiedBy ? `by ${review.verifiedBy}` : ""}</span>}
    </span>
  );
}
