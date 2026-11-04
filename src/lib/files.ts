import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { UPLOADS_DIR } from "@/lib/db";
import { documents, chunks } from "@/lib/db/schema";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_READ_CHARS = 30_000;

const TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "csv", "tsv", "json", "log", "yaml", "yml",
  "toml", "ini", "cfg", "xml", "html", "htm", "css", "js", "jsx", "ts",
  "tsx", "py", "java", "c", "cpp", "h", "cs", "go", "rs", "rb", "php",
  "sh", "bat", "ps1", "sql", "r", "swift", "kt", "vue", "svelte", "env",
  "gitignore", "dockerfile",
]);

export type UploadedDoc = {
  id: string;
  filename: string;
  status: string;
  createdAt: Date;
};

function safeFilename(name: string): string {
  return name.replace(/[^\w.\- ()\[\]]+/g, "_").slice(0, 150);
}

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : "";
}

async function extractText(
  filename: string,
  buffer: Buffer,
): Promise<string> {
  const ext = extensionOf(filename);

  if (ext === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return text.trim();
  }

  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (TEXT_EXTENSIONS.has(ext) || ext === "" || ext.length > 8) {
    return buffer.toString("utf-8");
  }

  throw new Error(
    `Unsupported file type ".${ext}". Supported: PDF, DOCX, and plain-text formats (txt, md, csv, json, code files, …).`,
  );
}

export async function saveUpload(
  file: File,
): Promise<{ doc: UploadedDoc; text: string }> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      `"${file.name}" is larger than ${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB.`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = safeFilename(file.name);
  const id = randomUUID();

  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(join(UPLOADS_DIR, `${id}-${filename}`), buffer);

  let text = "";
  let status = "ready";
  let error: string | null = null;
  try {
    text = await extractText(filename, buffer);
  } catch (e) {
    status = "error";
    error = e instanceof Error ? e.message : String(e);
    await unlink(join(UPLOADS_DIR, `${id}-${filename}`)).catch(() => {});
  }

  const now = new Date();
  await db.insert(documents).values({
    id,
    filename,
    content: status === "ready" ? text : null,
    status,
    error,
    createdAt: now,
  });

  if (status === "error") {
    throw new Error(error ?? "Failed to process file.");
  }

  void (await import("@/lib/rag/ingest"))
    .ingestDocument(id)
    .catch(err => {
      console.error(
        `Auto-indexing failed for "${filename}":`,
        err instanceof Error ? err.message : err,
      );
    });

  return { doc: { id, filename, status, createdAt: now }, text };
}

export async function listDocuments(): Promise<UploadedDoc[]> {
  const rows = await db
    .select({
      id: documents.id,
      filename: documents.filename,
      status: documents.status,
      createdAt: documents.createdAt,
    })
    .from(documents)
    .orderBy(desc(documents.createdAt));
  return rows;
}

export async function findDocumentByText(filename: string) {
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.filename, filename))
    .orderBy(desc(documents.createdAt));
  const ready = rows.find(r => r.status === "ready" && r.content);
  return ready ?? rows[0] ?? null;
}

export async function listReadyFileNames(limit = 20): Promise<string[]> {
  const rows = await db
    .select({ filename: documents.filename })
    .from(documents)
    .orderBy(desc(documents.createdAt))
    .limit(limit);
  return [...new Set(rows.map(r => r.filename))];
}

export async function deleteDocument(id: string): Promise<boolean> {
  const rows = await db
    .delete(documents)
    .where(eq(documents.id, id))
    .returning({ id: documents.id, filename: documents.filename });
  if (rows.length === 0) return false;
  await db.delete(chunks).where(eq(chunks.documentId, id));
  await unlink(join(UPLOADS_DIR, `${rows[0].id}-${rows[0].filename}`)).catch(
    () => {},
  );
  return true;
}

export function truncateForTool(text: string): string {
  if (text.length <= MAX_READ_CHARS) return text;
  return (
    text.slice(0, MAX_READ_CHARS) +
    `\n\n[... truncated — ${text.length - MAX_READ_CHARS} more characters. Use maxChars/offset parameters via knowledge base search for large files.]`
  );
}
