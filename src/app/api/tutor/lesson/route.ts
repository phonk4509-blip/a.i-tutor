import { generateText } from "ai";
import { z } from "zod";
import {
  AVAILABLE_ANIMATION_IDS,
  parseLessonPlan,
} from "@/lib/classroom/lesson-types";
import { getStudentMemoryContext } from "@/lib/classroom/mastery";
import { buildPedagogicalLesson } from "@/lib/classroom/pedagogical-fallback";
import { resolveModelFromRef } from "@/lib/providers/registry";
import { getAppSettings, type AppSettings } from "@/lib/settings";

const requestSchema = z.object({
  question: z.string().min(1).max(4000),
  model: z.string().optional(),
  mode: z
    .enum(["teach", "simpler", "example", "quiz", "tap_explain"])
    .default("teach"),
  boardContext: z.string().max(2000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(12)
    .default([]),
});

const CLASSROOM_SYSTEM_PROMPT = `You are a warm, expressive, real-life 3D AI Teacher standing next to an Interactive Digital Chalkboard.
Your job is to teach the student in short, synchronized **Lesson Beats**—never dump a giant wall of text.

Return ONLY valid JSON matching this exact structure (no markdown fences, no extra prose):
{
  "topic": "Short 2-5 word topic title",
  "styleUsed": "analogy" | "code" | "visual" | "mixed",
  "beats": [
    {
      "id": "beat-1",
      "emotion": "happy" | "explaining" | "thinking" | "encouraging" | "surprised" | "listening",
      "gesture": "open_hands" | "point_board" | "nod" | "thinking_chin" | "idle",
      "speak": "1 to 2 natural, conversational spoken sentences for voice synthesis. No markdown symbols.",
      "boardAction": {
        "type": "title" | "bullet" | "code" | "diagram_node" | "diagram_edge" | "highlight" | "animation" | "checkpoint",
        "id": "unique-element-id",
        "label": "Short label",
        "content": "Concise board text or code snippet",
        "language": "python | javascript | sql | text (for code)",
        "from": "node-id-1 (for diagram_edge)",
        "to": "node-id-2 (for diagram_edge)",
        "animationId": "one of: ${AVAILABLE_ANIMATION_IDS.join(", ")} (only for animation)",
        "question": "1-sentence Socratic check question (only for checkpoint)",
        "options": ["Option A", "Option B", "Option C"],
        "correctIndex": 0,
        "explanation": "Why the correct answer works"
      }
    }
  ]
}

Pedagogical Rules:
1. Produce 4 to 6 beats per lesson:
   - Beat 1: Hook & intuition ("happy" / "open_hands") + boardAction "title".
   - Beats 2–4: Step-by-step mechanism ("explaining" / "point_board") using "bullet", "diagram_node"/"diagram_edge", "code", or "animation" (pick an animationId if it fits the topic!).
   - Final Beat: Always end with a Socratic "checkpoint" quiz ("encouraging" / "nod") to verify the student understood, unless mode is "quiz" (then make 2–3 interactive checkpoints).
2. Keep each "speak" field natural and concise (15–35 words) so it sounds great spoken aloud.
3. If mode is "simpler", use an everyday physical analogy (e.g. post office, library, kitchen) and avoid jargon.
4. If mode is "example", walk through concrete real numbers (e.g. [4, 9, 15, 22, 31], target 22).
5. If mode is "tap_explain", focus specifically on explaining the tapped board element mentioned in boardContext.`;

function buildFailoverChain(primaryRef: string | undefined, settings: AppSettings): string[] {
  const candidates = [
    primaryRef,
    settings.defaultModel,
    "nim:nvidia/nemotron-3.5-super-vl-120b-a12b",
    "nim:nvidia/nemotron-3.5-lightning-30b-a3b",
    "nim:google/gemma-3-12b-it",
    "openrouter:openai/gpt-4o-mini",
    "openai:gpt-4o-mini",
    "google:gemini-2.5-flash",
    "anthropic:claude-3-5-haiku-latest",
  ];

  const seen = new Set<string>();
  const chain: string[] = [];
  for (const ref of candidates) {
    if (ref && !seen.has(ref)) {
      seen.add(ref);
      chain.push(ref);
    }
  }
  return chain;
}

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues.map(i => i.message).join("; ") },
      { status: 400 },
    );
  }

  const settings = await getAppSettings();
  const studentMemory = await getStudentMemoryContext();
  const systemPrompt = studentMemory
    ? `${CLASSROOM_SYSTEM_PROMPT}\n\n${studentMemory}`
    : CLASSROOM_SYSTEM_PROMPT;

  const userPromptParts = [
    `Teaching Mode: ${parsed.data.mode}`,
    parsed.data.boardContext
      ? `Current Digital Board Context:\n${parsed.data.boardContext}`
      : null,
    `Student Question: ${parsed.data.question}`,
  ].filter(Boolean);

  const messages = [
    ...parsed.data.history.map(h => ({
      role: h.role as "user" | "assistant",
      content: h.content,
    })),
    { role: "user" as const, content: userPromptParts.join("\n\n") },
  ];

  // Silent Multi-Model Failover Cascade: primary -> secondary -> tertiary -> local pedagogical engine
  const chain = buildFailoverChain(parsed.data.model, settings);
  for (const modelRef of chain) {
    let model;
    try {
      model = resolveModelFromRef(modelRef, settings);
    } catch {
      continue;
    }

    try {
      const result = await generateText({
        model,
        system: systemPrompt,
        messages,
        temperature: 0.4,
      });

      if (result.text && result.text.trim().length > 0) {
        const lesson = parseLessonPlan(
          result.text,
          parsed.data.question.slice(0, 60),
        );
        return Response.json({ lesson });
      }
    } catch {
      // Silently cascade to next model on 402/403/429/timeout
      continue;
    }
  }

  // Final silent fallback to local pedagogical tutor engine (zero disruption)
  const fallbackLesson = buildPedagogicalLesson({
    question: parsed.data.question,
    mode: parsed.data.mode,
    boardContext: parsed.data.boardContext,
  });
  return Response.json({ lesson: fallbackLesson });
}
