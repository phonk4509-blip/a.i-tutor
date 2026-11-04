import { randomUUID } from "node:crypto";
import { and, desc, eq, notInArray } from "drizzle-orm";
import type { UIMessage } from "ai";
import { db } from "@/lib/db";
import { conversations, messages } from "@/lib/db/schema";

function deriveTitle(uiMessages: UIMessage[]): string | null {
  const firstUser = uiMessages.find(m => m.role === "user");
  if (!firstUser) return null;
  const text = firstUser.parts
    .map(part => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
  if (!text) return null;
  const compact = text.replace(/\s+/g, " ");
  return compact.length > 60 ? `${compact.slice(0, 57)}...` : compact;
}

export async function persistConversation(
  conversationId: string,
  modelRef: string,
  uiMessages: UIMessage[],
): Promise<void> {
  const now = new Date();

  const existing = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId));

  const derivedTitle = deriveTitle(uiMessages);

  if (existing.length === 0) {
    await db.insert(conversations).values({
      id: conversationId,
      title: derivedTitle ?? "New chat",
      model: modelRef,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    await db
      .update(conversations)
      .set({
        model: modelRef,
        updatedAt: now,
        ...(existing[0].title === "New chat" && derivedTitle
          ? { title: derivedTitle }
          : {}),
      })
      .where(eq(conversations.id, conversationId));
  }

  if (uiMessages.length === 0) return;

  const currentIds: string[] = [];
  for (const m of uiMessages) {
    const id = m.id || randomUUID();
    currentIds.push(id);
    await db
      .insert(messages)
      .values({
        id,
        conversationId,
        role: m.role,
        parts: m.parts as unknown[],
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: messages.id,
        set: { role: m.role, parts: m.parts as unknown[] },
      });
  }

  await db
    .delete(messages)
    .where(
      and(
        eq(messages.conversationId, conversationId),
        notInArray(messages.id, currentIds),
      ),
    );
}

export async function listConversations() {
  return db
    .select()
    .from(conversations)
    .orderBy(desc(conversations.updatedAt));
}

export async function getConversationWithMessages(id: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));
  if (!conversation) return null;
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(messages.createdAt);
  return {
    ...conversation,
    messages: rows.map(r => ({
      id: r.id,
      role: r.role,
      parts: r.parts as UIMessage["parts"],
    })),
  };
}
