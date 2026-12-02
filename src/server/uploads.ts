import "server-only";
import path from "node:path";

/** Where admin-uploaded media (hero videos) is stored. Mount a volume here in Docker. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

export const VIDEO_TYPES: Record<string, string> = { "video/mp4": ".mp4", "video/webm": ".webm" };
export const MAX_VIDEO = 50 * 1024 * 1024;

/** Only names this server generated: uuid + allowed extension. Blocks path traversal. */
export const safeName = (n: string) => /^[0-9a-f-]{36}\.(mp4|webm)$/.test(n);

/** Document uploads (SRS FR-PRO-007): type is checked by extension and by the file's first bytes. */
export const DOC_TYPES_ALLOWED: Record<string, { mime: string; magic: number[] }> = {
  pdf: { mime: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  png: { mime: "image/png", magic: [0x89, 0x50, 0x4e, 0x47] },
  jpg: { mime: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
  jpeg: { mime: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", magic: [0x50, 0x4b, 0x03, 0x04] }, // zip
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", magic: [0x50, 0x4b, 0x03, 0x04] },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", magic: [0x50, 0x4b, 0x03, 0x04] },
  csv: { mime: "text/csv", magic: [] },
  webp: { mime: "image/webp", magic: [0x52, 0x49, 0x46, 0x46] }, // RIFF
  // Voice notes recorded in the chat.
  webm: { mime: "audio/webm", magic: [0x1a, 0x45, 0xdf, 0xa3] },
  ogg: { mime: "audio/ogg", magic: [0x4f, 0x67, 0x67, 0x53] }, // OggS
};
export const MAX_DOC = 10 * 1024 * 1024;
export const FILES_DIR = () => path.join(UPLOAD_DIR, "files");
export const safeFileId = (n: string) => /^[0-9a-f-]{36}$/.test(n);
