import { z } from "zod";
import {
  getStudentMemoryContext,
  listStudentMastery,
  recordMasterySignal,
} from "@/lib/classroom/mastery";

const signalSchema = z.object({
  topic: z.string().min(1).max(120),
  signal: z.enum([
    "lesson_completed",
    "simpler_requested",
    "example_requested",
    "quiz_correct",
    "quiz_incorrect",
    "tap_question",
  ]),
  styleUsed: z.string().max(30).optional(),
  note: z.string().max(300).optional(),
});

export async function GET() {
  try {
    const [items, memoryContext] = await Promise.all([
      listStudentMastery(20),
      getStudentMemoryContext(),
    ]);
    return Response.json({ items, memoryContext });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to load mastery" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signalSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues.map(i => i.message).join("; ") },
      { status: 400 },
    );
  }

  try {
    const updated = await recordMasterySignal(parsed.data);
    return Response.json(updated);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to record mastery" },
      { status: 500 },
    );
  }
}
