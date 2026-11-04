import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { mcpServers } from "@/lib/db/schema";
import {
  closeMcpServer,
  testMcpConnection,
} from "@/lib/mcp/client";

const MASK = "***";

const serverSchema = z.object({
  name: z.string().min(1).max(60),
  transport: z.enum(["stdio", "http"]),
  command: z.string().min(1).optional().nullable(),
  args: z.array(z.string()).optional().nullable(),
  url: z.string().url().optional().nullable(),
  env: z.record(z.string(), z.string()).optional().nullable(),
  enabled: z.boolean().optional(),
});

type ServerInput = z.infer<typeof serverSchema>;

function validateTransport(input: ServerInput): string | null {
  if (input.transport === "stdio" && !input.command) {
    return "command is required for stdio transport";
  }
  if (input.transport === "http" && !input.url) {
    return "url is required for http transport";
  }
  return null;
}

function maskEnv(
  env: Record<string, string> | null,
): Record<string, string> | null {
  if (!env) return null;
  return Object.fromEntries(Object.keys(env).map(k => [k, MASK]));
}

function unmaskEnv(
  incoming: Record<string, string> | null | undefined,
  stored: Record<string, string> | null,
): Record<string, string> | null {
  if (!incoming) return stored;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(incoming)) {
    result[key] = value === MASK ? (stored?.[key] ?? "") : value;
  }
  return result;
}

function serialize(row: {
  id: string;
  name: string;
  transport: string;
  command: string | null;
  args: string[] | null;
  url: string | null;
  env: Record<string, string> | null;
  enabled: boolean;
  createdAt: Date;
}) {
  return {
    id: row.id,
    name: row.name,
    transport: row.transport,
    command: row.command,
    args: row.args,
    url: row.url,
    env: maskEnv(row.env),
    enabled: row.enabled,
    createdAt: row.createdAt,
  };
}

export async function GET() {
  const rows = await db
    .select()
    .from(mcpServers)
    .orderBy(mcpServers.createdAt);
  return Response.json({ servers: rows.map(serialize) });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = (body as { action?: string }).action;
  if (action === "test") {
    const config = (body as { config?: unknown }).config;
    const parsedConfig = serverSchema.safeParse(config);
    if (!parsedConfig.success) {
      return Response.json(
        { error: "Invalid server config" },
        { status: 400 },
      );
    }
    const transportError = validateTransport(parsedConfig.data);
    if (transportError) {
      return Response.json({ error: transportError }, { status: 400 });
    }
    const { name, transport, command, args, url, env } = parsedConfig.data;
    const result = await testMcpConnection({
      name,
      transport,
      command,
      args,
      url,
      env: unmaskEnv(env, null),
    });
    return Response.json(result);
  }

  const parsed = serverSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }
  const transportError = validateTransport(parsed.data);
  if (transportError) {
    return Response.json({ error: transportError }, { status: 400 });
  }

  const { enabled, ...rest } = parsed.data;
  const id = crypto.randomUUID();
  const now = new Date();

  await db.insert(mcpServers).values({
    id,
    name: rest.name,
    transport: rest.transport,
    command: rest.command ?? null,
    args: rest.args ?? null,
    url: rest.url ?? null,
    env: rest.env ?? null,
    enabled: enabled ?? true,
    createdAt: now,
  });

  const [row] = await db
    .select()
    .from(mcpServers)
    .where(eq(mcpServers.id, id));
  return Response.json({ server: serialize(row) }, { status: 201 });
}

export async function PATCH(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = serverSchema
    .extend({ id: z.string().min(1) })
    .safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const { id, enabled, ...rest } = parsed.data;
  const [existing] = await db
    .select()
    .from(mcpServers)
    .where(eq(mcpServers.id, id));
  if (!existing) {
    return Response.json({ error: "Server not found" }, { status: 404 });
  }

  const transportError = validateTransport(rest);
  if (transportError) {
    return Response.json({ error: transportError }, { status: 400 });
  }

  await db
    .update(mcpServers)
    .set({
      name: rest.name,
      transport: rest.transport,
      command: rest.command ?? null,
      args: rest.args ?? null,
      url: rest.url ?? null,
      env: unmaskEnv(rest.env, existing.env),
      enabled: enabled ?? existing.enabled,
    })
    .where(eq(mcpServers.id, id));

  await closeMcpServer(id);

  const [row] = await db
    .select()
    .from(mcpServers)
    .where(eq(mcpServers.id, id));
  return Response.json({ server: serialize(row) });
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return Response.json(
      { error: "id query param required" },
      { status: 400 },
    );
  }
  await db.delete(mcpServers).where(eq(mcpServers.id, id));
  await closeMcpServer(id);
  return Response.json({ ok: true });
}
