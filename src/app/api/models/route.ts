import { discoverModels } from "@/lib/providers/discovery";
import { PROVIDERS, type ProviderId } from "@/lib/providers/registry";


export async function GET(req: Request) {
  const url = new URL(req.url);
  const provider = url.searchParams.get("provider");

  if (provider === "all") {
    const results = await Promise.all(
      PROVIDERS.map(async p => discoverModels(p.id)),
    );
    return Response.json({ providers: results });
  }

  if (!provider || !PROVIDERS.some(p => p.id === provider)) {
    return Response.json(
      { error: "Unknown provider. Use ?provider=<id> or ?provider=all" },
      { status: 400 },
    );
  }

  const result = await discoverModels(provider as ProviderId);
  return Response.json(result);
}
