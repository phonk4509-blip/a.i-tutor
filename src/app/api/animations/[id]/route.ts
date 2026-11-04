import { deleteAnimation, getAnimationHtml, getAnimationMeta } from "@/lib/animations";
import { prepareBoardHtml } from "@/lib/motion-boards";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const html = await getAnimationHtml(id);
  if (html === null) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return new Response(prepareBoardHtml(html), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // Sandboxed (opaque origin): model-generated code cannot reach this
      // app's APIs, storage or cookies even when opened as a top-level page.
      "Content-Security-Policy": "sandbox allow-scripts allow-pointer-lock allow-fullscreen",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const existing = await getAnimationMeta(id);
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await deleteAnimation(id);
  return Response.json({ ok: true });
}
