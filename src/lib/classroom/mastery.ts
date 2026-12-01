import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { studentMastery } from "@/lib/db/schema";

export type MasterySignalType =
  | "lesson_completed"
  | "simpler_requested"
  | "example_requested"
  | "quiz_correct"
  | "quiz_incorrect"
  | "tap_question";

let tableEnsured = false;

export async function ensureMasteryTable(): Promise<void> {
  if (tableEnsured) return;
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS student_mastery (
      topic TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'practicing',
      struggle_count INTEGER NOT NULL DEFAULT 0,
      quiz_correct INTEGER NOT NULL DEFAULT 0,
      quiz_attempts INTEGER NOT NULL DEFAULT 0,
      preferred_style TEXT NOT NULL DEFAULT 'mixed',
      last_notes TEXT,
      updated_at INTEGER NOT NULL
    )
  `);
  tableEnsured = true;
}

function normalizeTopic(topic: string): string {
  return topic.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80) || "general";
}

export async function recordMasterySignal(params: {
  topic: string;
  signal: MasterySignalType;
  styleUsed?: string;
  note?: string;
}) {
  await ensureMasteryTable();
  const key = normalizeTopic(params.topic);
  const existing = await db
    .select()
    .from(studentMastery)
    .where(eq(studentMastery.topic, key))
    .limit(1);

  const now = new Date();
  const prev = existing[0];

  let struggleCount = prev?.struggleCount ?? 0;
  let quizCorrect = prev?.quizCorrect ?? 0;
  let quizAttempts = prev?.quizAttempts ?? 0;
  let preferredStyle = params.styleUsed || prev?.preferredStyle || "mixed";

  switch (params.signal) {
    case "simpler_requested":
    case "tap_question":
      struggleCount += 1;
      break;
    case "example_requested":
      preferredStyle = "analogy";
      break;
    case "quiz_correct":
      quizAttempts += 1;
      quizCorrect += 1;
      break;
    case "quiz_incorrect":
      quizAttempts += 1;
      struggleCount += 1;
      break;
    case "lesson_completed":
      break;
  }

  let status = "practicing";
  if (quizAttempts > 0 && quizCorrect / quizAttempts >= 0.75 && struggleCount <= 1) {
    status = "mastered";
  } else if (struggleCount >= 2 || (quizAttempts > 0 && quizCorrect / quizAttempts < 0.5)) {
    status = "needs_review";
  }

  if (prev) {
    await db
      .update(studentMastery)
      .set({
        status,
        struggleCount,
        quizCorrect,
        quizAttempts,
        preferredStyle,
        lastNotes: params.note ?? prev.lastNotes,
        updatedAt: now,
      })
      .where(eq(studentMastery.topic, key));
  } else {
    await db.insert(studentMastery).values({
      topic: key,
      status,
      struggleCount,
      quizCorrect,
      quizAttempts,
      preferredStyle,
      lastNotes: params.note ?? null,
      updatedAt: now,
    });
  }

  return { topic: key, status, struggleCount, quizCorrect, quizAttempts, preferredStyle };
}

export async function listStudentMastery(limit = 15) {
  await ensureMasteryTable();
  return db
    .select()
    .from(studentMastery)
    .orderBy(desc(studentMastery.updatedAt))
    .limit(limit);
}

export async function getStudentMemoryContext(): Promise<string> {
  const rows = await listStudentMastery(10);
  if (rows.length === 0) return "";

  const mastered = rows.filter(r => r.status === "mastered").map(r => r.topic);
  const needsReview = rows.filter(r => r.status === "needs_review").map(r => r.topic);
  const practicing = rows.filter(r => r.status === "practicing").map(r => r.topic);
  const topStyle = rows[0]?.preferredStyle || "mixed";

  const lines: string[] = ["## Student Learning Memory (from local SQLite history)"];
  if (mastered.length) lines.push(`- Already mastered: ${mastered.join(", ")}`);
  if (needsReview.length) lines.push(`- Needs extra care / review: ${needsReview.join(", ")}`);
  if (practicing.length) lines.push(`- Currently practicing: ${practicing.join(", ")}`);
  lines.push(`- Preferred teaching style: ${topStyle}`);
  lines.push(
    "Adapt your pacing to this student: connect new ideas to mastered topics, slow down and use concrete analogies if a topic needs review.",
  );

  return lines.join("\n");
}
