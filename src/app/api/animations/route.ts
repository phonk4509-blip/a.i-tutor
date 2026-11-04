import { z } from "zod";
import { listAnimations, saveAnimation } from "@/lib/animations";

const createSchema = z.object({
  name: z.string().min(1).max(80),
  html: z.string().min(1).max(500_000),
});

export async function GET() {
  const animations = await listAnimations();
  return Response.json({ animations });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "name and html are required (html max 500KB)" },
      { status: 400 },
    );
  }
  try {
    const meta = await saveAnimation(parsed.data.name, parsed.data.html);
    return Response.json(
      { ...meta, url: `/api/animations/${meta.id}` },
      { status: 201 },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Save failed" },
      { status: 400 },
    );
  }
}
