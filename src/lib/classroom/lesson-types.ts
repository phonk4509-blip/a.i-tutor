import { z } from "zod";

export const TeacherEmotionSchema = z.enum([
  "explaining",
  "happy",
  "thinking",
  "encouraging",
  "surprised",
  "listening",
]);
export type TeacherEmotion = z.infer<typeof TeacherEmotionSchema>;

export const TeacherGestureSchema = z.enum([
  "idle",
  "point_board",
  "nod",
  "open_hands",
  "thinking_chin",
]);
export type TeacherGesture = z.infer<typeof TeacherGestureSchema>;

export const BoardActionSchema = z.object({
  type: z.enum([
    "title",
    "bullet",
    "code",
    "diagram_node",
    "diagram_edge",
    "highlight",
    "animation",
    "checkpoint",
  ]),
  id: z.string().optional(),
  label: z.string().optional(),
  content: z.string().optional(),
  language: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  animationId: z.string().optional(),
  question: z.string().optional(),
  options: z.array(z.string()).optional(),
  correctIndex: z.number().int().min(0).optional(),
  explanation: z.string().optional(),
});
export type BoardAction = z.infer<typeof BoardActionSchema>;

export const LessonBeatSchema = z.object({
  id: z.string().default(() => `beat-${Math.random().toString(36).slice(2, 8)}`),
  emotion: TeacherEmotionSchema.default("explaining"),
  gesture: TeacherGestureSchema.default("point_board"),
  speak: z.string().min(1),
  boardAction: BoardActionSchema.optional(),
});
export type LessonBeat = z.infer<typeof LessonBeatSchema>;

export const LessonPlanSchema = z.object({
  topic: z.string().min(1).default("Concept Lesson"),
  summary: z.string().optional(),
  styleUsed: z.enum(["analogy", "code", "visual", "mixed"]).default("mixed"),
  beats: z.array(LessonBeatSchema).min(1),
});
export type LessonPlan = z.infer<typeof LessonPlanSchema>;

export const AVAILABLE_ANIMATION_IDS = [
  "how-the-internet-works",
  "how-databases-work",
  "how-loops-work",
  "how-arrays-work",
  "binary-search",
  "train-moving-tracks",
  "cat-chasing-laser",
] as const;

/**
 * Extracts a valid LessonPlan from LLM output, stripping markdown fences
 * and falling back gracefully to a multi-beat lesson if JSON parsing fails.
 */
export function parseLessonPlan(rawText: string, fallbackTopic = "Lesson"): LessonPlan {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const jsonCandidate = cleaned.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(jsonCandidate);
      const result = LessonPlanSchema.safeParse(parsed);
      if (result.success) {
        return {
          ...result.data,
          beats: result.data.beats.map((b, idx) => ({
            ...b,
            id: b.id || `beat-${idx + 1}`,
          })),
        };
      }
    } catch {
      // Fall through to sentence-based fallback
    }
  }

  // Fallback: split plain text into natural spoken beats on the board
  const paragraphs = rawText
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .slice(0, 5);

  const beats: LessonBeat[] = (paragraphs.length > 0 ? paragraphs : [rawText.trim() || "Let's explore this together."]).map(
    (text, idx) => ({
      id: `beat-${idx + 1}`,
      emotion: idx === 0 ? "happy" : "explaining",
      gesture: idx === 0 ? "open_hands" : "point_board",
      speak: text.replace(/[#*`]/g, "").slice(0, 320),
      boardAction:
        idx === 0
          ? { type: "title", id: "title-1", content: fallbackTopic }
          : { type: "bullet", id: `pt-${idx}`, label: `Step ${idx}`, content: text.slice(0, 220) },
    }),
  );

  return {
    topic: fallbackTopic,
    styleUsed: "mixed",
    beats,
  };
}
