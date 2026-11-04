import { z } from "zod";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { conversations } from "@/lib/db/schema";
import { listConversations } from "@/lib/chat/persist";


const createSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1).max(200).optional(),
  model: z.string().min(1).optional(),
});

export async function GET() {
  const items = await listConversations();
  return Response.json({ conversations: items });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const now = new Date();
  const row = {
    id: parsed.data.id ?? randomUUID(),
    title: parsed.data.title ?? "New chat",
    model: parsed.data.model ?? null,
    createdAt: now,
    updatedAt: now,
  };

  const existing = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.id, row.id));

  if (existing.length > 0) {
    return Response.json({ conversation: row });
  }

  await db.insert(conversations).values(row);
  return Response.json({ conversation: row }, { status: 201 });
}
