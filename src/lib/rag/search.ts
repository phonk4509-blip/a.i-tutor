import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { chunks, documents } from "@/lib/db/schema";
import { cosineSimilarity, embedQuery, fromBlob } from "@/lib/rag/embed";

export type KnowledgeHit = {
  filename: string;
  text: string;
  score: number;
  chunkIndex: number;
};

export async function searchKnowledge(
  query: string,
  topK = 5,
): Promise<KnowledgeHit[]> {
  const queryVector = await embedQuery(query);

  const rows = await db
    .select({
      text: chunks.text,
      idx: chunks.idx,
      filename: documents.filename,
      embedding: chunks.embedding,
    })
    .from(chunks)
    .innerJoin(documents, eq(chunks.documentId, documents.id));

  if (rows.length === 0) return [];

  const scored = rows.map(row => ({
    filename: row.filename,
    text: row.text,
    idx: row.idx,
    score: cosineSimilarity(
      new Float32Array(queryVector),
      fromBlob(row.embedding),
    ),
  }));

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, topK).map(s => ({
    filename: s.filename,
    text: s.text,
    score: Number(s.score.toFixed(4)),
    chunkIndex: s.idx,
  }));
}

export async function knowledgeStats(): Promise<{
  documents: number;
  chunks: number;
}> {
  const docs = await db
    .select()
    .from(documents)
    .orderBy(desc(documents.createdAt));
  const chunkRows = await db.select({ id: chunks.id }).from(chunks);
  const indexed = new Set(
    docs
      .filter(d => d.status === "indexed")
      .map(d => d.id),
  ).size;
  return { documents: indexed, chunks: chunkRows.length };
}
