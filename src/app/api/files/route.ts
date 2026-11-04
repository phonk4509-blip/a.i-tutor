import { z } from "zod";
import {
  deleteDocument,
  listDocuments,
  saveUpload,
} from "@/lib/files";

export async function GET() {
  const docs = await listDocuments();
  return Response.json({
    documents: docs.map(d => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json(
      { error: "Expected multipart form data" },
      { status: 400 },
    );
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return Response.json({ error: "No files provided" }, { status: 400 });
  }

  const saved: { id: string; filename: string }[] = [];
  const errors: { filename: string; error: string }[] = [];

  for (const file of files) {
    try {
      const { doc } = await saveUpload(file);
      saved.push({ id: doc.id, filename: doc.filename });
    } catch (error) {
      errors.push({
        filename: file.name,
        error: error instanceof Error ? error.message : "Upload failed",
      });
    }
  }

  if (saved.length === 0) {
    return Response.json(
      { error: errors[0]?.error ?? "Upload failed", errors },
      { status: 400 },
    );
  }

  return Response.json({ uploaded: saved, errors }, { status: 201 });
}

const deleteQuery = z.object({ id: z.string().min(1) });

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const parsed = deleteQuery.safeParse({ id: url.searchParams.get("id") });
  if (!parsed.success) {
    return Response.json({ error: "id query param required" }, { status: 400 });
  }
  const ok = await deleteDocument(parsed.data.id);
  if (!ok) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
