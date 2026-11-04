import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { eq } from "drizzle-orm";
import { jsonSchema, tool, type ToolSet } from "ai";
import { db } from "@/lib/db";
import { mcpServers } from "@/lib/db/schema";

export type McpServerConfig = {
  name: string;
  transport: "stdio" | "http";
  command?: string | null;
  args?: string[] | null;
  url?: string | null;
  env?: Record<string, string> | null;
};

const CONNECT_TIMEOUT_MS = 8_000;
const RESULT_CHAR_LIMIT = 25_000;

const clients = new Map<string, Client>();

function sanitizeName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
}

function buildEnv(
  extra: Record<string, string> | null | undefined,
): Record<string, string> {
  const base: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === "string") base[key] = value;
  }
  return { ...base, ...(extra ?? {}) };
}

async function createClient(config: McpServerConfig): Promise<Client> {
  let transport: StdioClientTransport | StreamableHTTPClientTransport;
  if (config.transport === "http") {
    if (!config.url) throw new Error("HTTP transport requires a URL.");
    transport = new StreamableHTTPClientTransport(new URL(config.url), {
      requestInit: config.env
        ? { headers: config.env as Record<string, string> }
        : undefined,
    });
  } else {
    if (!config.command) throw new Error("stdio transport requires a command.");
    transport = new StdioClientTransport({
      command: config.command,
      args: config.args ?? [],
      env: buildEnv(config.env),
    });
  }

  const client = new Client({
    name: "universal-ai-assistant",
    version: "0.1.0",
  });

  const connectPromise = client.connect(transport);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Connection timed out.")),
      CONNECT_TIMEOUT_MS,
    );
  });

  try {
    await Promise.race([connectPromise, timeout]);
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }

  return client;
}

async function getClient(row: {
  id: string;
  name: string;
  transport: string;
  command: string | null;
  args: string[] | null;
  url: string | null;
  env: Record<string, string> | null;
}): Promise<Client> {
  const cached = clients.get(row.id);
  if (cached) return cached;
  const client = await createClient({
    name: row.name,
    transport: row.transport === "http" ? "http" : "stdio",
    command: row.command,
    args: row.args,
    url: row.url,
    env: row.env,
  });
  clients.set(row.id, client);
  return client;
}

export async function closeMcpServer(id: string): Promise<void> {
  const client = clients.get(id);
  if (!client) return;
  clients.delete(id);
  await client.close().catch(() => {});
}

export async function closeAllMcpServers(): Promise<void> {
  await Promise.all([...clients.keys()].map(id => closeMcpServer(id)));
}

function extractResultText(result: {
  content?: unknown;
  isError?: boolean;
}): string {
  const content = Array.isArray(result.content) ? result.content : [];
  const textParts = content
    .filter(
      (part): part is { type: "text"; text: string } =>
        typeof part === "object" &&
        part !== null &&
        (part as { type?: unknown }).type === "text" &&
        typeof (part as { text?: unknown }).text === "string",
    )
    .map(part => part.text);

  if (textParts.length > 0) {
    const joined = textParts.join("\n");
    return joined.length > RESULT_CHAR_LIMIT
      ? `${joined.slice(0, RESULT_CHAR_LIMIT)}… [truncated]`
      : joined;
  }
  const fallback = JSON.stringify(content);
  return fallback.length > RESULT_CHAR_LIMIT
    ? `${fallback.slice(0, RESULT_CHAR_LIMIT)}… [truncated]`
    : fallback;
}

export async function buildMcpTools(): Promise<ToolSet> {
  const rows = await db
    .select()
    .from(mcpServers)
    .where(eq(mcpServers.enabled, true));

  const tools: ToolSet = {};

  for (const row of rows) {
    try {
      const client = await getClient(row);
      const { tools: remoteTools } = await client.listTools();

      for (const remote of remoteTools) {
        const toolName = `mcp__${sanitizeName(row.name)}__${sanitizeName(remote.name)}`;
        tools[toolName] = tool({
          description: `[MCP server "${row.name}"] ${remote.description ?? remote.name}`.trim(),
          inputSchema: jsonSchema(
            (remote.inputSchema ?? {
              type: "object",
              properties: {},
            }) as Record<string, unknown>,
          ),
          execute: async args => {
            let activeClient = client;
            try {
              const result = await activeClient.callTool({
                name: remote.name,
                arguments: args as Record<string, unknown>,
              });
              return {
                text: extractResultText(result as { content?: unknown }),
                isError: Boolean(result.isError),
              };
            } catch {
              await closeMcpServer(row.id);
              activeClient = await getClient(row);
              const result = await activeClient.callTool({
                name: remote.name,
                arguments: args as Record<string, unknown>,
              });
              return {
                text: extractResultText(result as { content?: unknown }),
                isError: Boolean(result.isError),
              };
            }
          },
        });
      }
    } catch (error) {
      console.error(
        `MCP server "${row.name}" unavailable:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  return tools;
}

export async function testMcpConnection(
  config: McpServerConfig,
): Promise<{ ok: boolean; tools: string[]; error?: string }> {
  try {
    const client = await createClient(config);
    try {
      const { tools } = await client.listTools();
      return { ok: true, tools: tools.map(t => t.name) };
    } finally {
      await client.close().catch(() => {});
    }
  } catch (error) {
    return {
      ok: false,
      tools: [],
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}
