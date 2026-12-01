import { z } from "zod";
import {
  composeAnimationFromIdea,
  composeAnimationFromCode,
  type ComposedAnimation,
} from "@/lib/animation-ideas";
import { saveAnimation } from "@/lib/animations";

const bodySchema = z.union([
  z
    .object({
      idea: z.string().min(1).max(2000),
    })
    .strict(),
  z
    .object({
      code: z.string().min(1).max(10000),
      title: z.string().max(120).optional(),
      language: z.string().max(40).optional(),
      style: z
        .enum(["stepper", "sorting", "binary-search", "pipeline", "tree", "callstack"])
        .optional(),
    })
    .strict(),
]);

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues.map(i => i.message).join("; ") },
      { status: 400 },
    );
  }

  try {
    let composed: ComposedAnimation;
    if ("code" in parsed.data) {
      composed = composeAnimationFromCode(parsed.data.code, {
        title: parsed.data.title,
        language: parsed.data.language,
        style: parsed.data.style,
      });
    } else {
      composed = composeAnimationFromIdea(parsed.data.idea);
    }

    const meta = await saveAnimation(composed.name, composed.html);
    return Response.json(
      {
        ...meta,
        url: `/api/animations/${meta.id}`,
        scene: composed.scene,
      },
      { status: 201 },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Generation failed" },
      { status: 500 },
    );
  }
}
