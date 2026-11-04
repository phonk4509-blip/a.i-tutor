import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { chunks, documents } from "@/lib/db/schema";
import { chunkText } from "@/lib/rag/chunk";
import { embedPassages, toBlob } from "@/lib/rag/embed";

export type IngestResult = {
  documentId: string;
  chunkCount: number;
};

const inFlight = new Map<string, Promise<IngestResult>>();

async function doIngest(documentId: string): Promise<IngestResult> {
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, documentId));
  if (!doc) {
    throw new Error("Document not found.");
  }
  if (doc.status === "error" || !doc.content) {
    throw new Error(`"${doc.filename}" has no extracted text to index.`);
  }

  const textChunks = chunkText(doc.content);
  if (textChunks.length === 0) {
    throw new Error(`"${doc.filename}" produced no indexable text.`);
  }

  const vectors = await embedPassages(textChunks.map(c => c.text));
  if (vectors.length !== textChunks.length) {
    throw new Error("Embedding count mismatch while indexing.");
  }

  await db
    .delete(chunks)
    .where(eq(chunks.documentId, documentId));

  await db.insert(chunks).values(
    textChunks.map((c, i) => ({
      id: randomUUID(),
      documentId,
      idx: c.idx,
      text: c.text,
      embedding: toBlob(vectors[i]),
    })),
  );

  await db
    .update(documents)
    .set({ status: "indexed" })
    .where(eq(documents.id, documentId));

  return { documentId, chunkCount: textChunks.length };
}

export function ingestDocument(documentId: string): Promise<IngestResult> {
  const existing = inFlight.get(documentId);
  if (existing) return existing;
  const promise = doIngest(documentId).finally(() => {
    inFlight.delete(documentId);
  });
  inFlight.set(documentId, promise);
  return promise;
}

export async function isIngested(documentId: string): Promise<boolean> {
  const rows = await db
    .select({ one: sql`1` })
    .from(chunks)
    .where(eq(chunks.documentId, documentId))
    .limit(1);
  return rows.length > 0;
}

export async function removeDocumentChunks(
  documentId: string,
): Promise<void> {
  await db.delete(chunks).where(eq(chunks.documentId, documentId));
  await db
    .update(documents)
    .set({ status: "ready" })
    .where(and(eq(documents.id, documentId)));
}
