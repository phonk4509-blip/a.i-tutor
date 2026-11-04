import { z } from "zod";
import {
  getAppSettings,
  maskSettings,
  updateAppSettings,
} from "@/lib/settings";


const providerPatchSchema = z.object({
  apiKey: z.string().nullable().optional(),
  baseURL: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
});

const putSchema = z.object({
  providers: z
    .record(z.string(), providerPatchSchema.nullable())
    .optional(),
  defaultModel: z.string().nullable().optional(),
});

export async function GET() {
  const settings = await getAppSettings();
  return Response.json(maskSettings(settings));
}

export async function PUT(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues.map(i => i.message).join("; ") },
      { status: 400 },
    );
  }

  const updated = await updateAppSettings(parsed.data);
  return Response.json(maskSettings(updated));
}
