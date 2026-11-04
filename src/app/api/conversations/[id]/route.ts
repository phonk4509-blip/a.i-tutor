import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { conversations, messages } from "@/lib/db/schema";
import {
  getConversationWithMessages,
} from "@/lib/chat/persist";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  model: z.string().min(1).nullable().optional(),
});

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const conversation = await getConversationWithMessages(id);
  if (!conversation) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ conversation });
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const updates: Partial<typeof conversations.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.model !== undefined) updates.model = parsed.data.model;

  const result = await db
    .update(conversations)
    .set(updates)
    .where(eq(conversations.id, id))
    .returning();

  if (result.length === 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ conversation: result[0] });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  await db.delete(messages).where(eq(messages.conversationId, id));
  const result = await db
    .delete(conversations)
    .where(eq(conversations.id, id))
    .returning();
  if (result.length === 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
