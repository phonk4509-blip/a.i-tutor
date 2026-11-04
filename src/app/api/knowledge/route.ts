import { z } from "zod";
import { ingestDocument, removeDocumentChunks } from "@/lib/rag/ingest";
import { knowledgeStats, searchKnowledge } from "@/lib/rag/search";

const ingestSchema = z.object({ documentId: z.string().min(1) });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q");
  if (query !== null) {
    if (!query.trim()) {
      return Response.json({ error: "q must not be empty" }, { status: 400 });
    }
    const topK = Math.min(
      Math.max(Number(url.searchParams.get("topK")) || 5, 1),
      10,
    );
    try {
      const results = await searchKnowledge(query, topK);
      return Response.json({ query, results });
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "Search failed" },
        { status: 500 },
      );
    }
  }

  const stats = await knowledgeStats();
  return Response.json(stats);
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = ingestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "documentId is required" },
      { status: 400 },
    );
  }

  try {
    const result = await ingestDocument(parsed.data.documentId);
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Indexing failed" },
      { status: 400 },
    );
  }
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return Response.json({ error: "id query param required" }, { status: 400 });
  }
  await removeDocumentChunks(id);
  return Response.json({ ok: true });
}
