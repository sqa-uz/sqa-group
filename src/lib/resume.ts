import { detectImage } from "@/lib/storage";

export type ResumeType = { ext: "pdf" | "docx" | "jpg" | "png"; mime: string };

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * What the uploaded file really is, judged by its content and never by its name.
 * Old .doc and anything with macros is refused: the office opens these files.
 */
export function detectResume(buffer: Buffer): ResumeType | null {
  // the PDF header may start anywhere in the first kilobyte
  if (buffer.subarray(0, 1024).includes("%PDF-")) return { ext: "pdf", mime: "application/pdf" };
  if (buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
    // zip entry names are stored uncompressed
    return buffer.includes("word/document") && !buffer.includes("vbaProject") ? { ext: "docx", mime: DOCX } : null;
  }
  const image = detectImage(buffer);
  return image && image.ext !== "webp" ? { ext: image.ext, mime: image.mime } : null;
}

/** "Резюме Иванов.exe" + pdf -> "Резюме Иванов.pdf": readable, safe in a header and on any disk. */
export function resumeFileName(original: string, ext: ResumeType["ext"]): string {
  const base = original
    .replace(/\.[^.]*$/, "")
    .replace(/[^\p{L}\p{N} ._-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return `${base || "resume"}.${ext}`;
}
