import { randomUUID } from "node:crypto";
import {
  APICallError,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { persistConversation } from "@/lib/chat/persist";
import { SYSTEM_PROMPT } from "@/lib/chat/system";
import {
  ProviderConfigError,
  resolveModelFromRef,
} from "@/lib/providers/registry";
import { getAppSettings } from "@/lib/settings";
import { buildTools } from "@/lib/tools/index";
import { buildMcpTools } from "@/lib/mcp/client";

function attachmentsOf(messages: UIMessage[]): string[] {
  const lastUser = [...messages]
    .reverse()
    .find(m => m.role === "user");
  if (!lastUser) return [];
  const names: string[] = [];
  for (const part of lastUser.parts) {
    if (part.type === "data-attachments") {
      const data = (part as { data?: { filenames?: unknown } }).data;
      if (Array.isArray(data?.filenames)) {
        for (const f of data.filenames) {
          if (typeof f === "string") names.push(f);
        }
      }
    }
  }
  return names;
}

function describeError(error: unknown): string {
  if (error instanceof ProviderConfigError) return error.message;
  if (error instanceof APICallError) {
    const status = error.statusCode ?? "unknown";
    let detail = "";
    const body: unknown = error.responseBody;
    if (typeof body === "string" && body) {
      try {
        const parsed = JSON.parse(body) as {
          detail?: string;
          title?: string;
          message?: string;
          error?: { message?: string };
        };
        detail =
          parsed.detail ??
          parsed.title ??
          parsed.message ??
          parsed.error?.message ??
          "";
      } catch {
        detail = body.slice(0, 300);
      }
    }
    const base = detail || error.message || "Provider request failed";
    return `Provider error (${status}): ${base}`;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong while contacting the model provider.";
}

export const maxDuration = 120;

export async function POST(req: Request) {
  let body: {
    messages?: UIMessage[];
    conversationId?: string;
    model?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { messages, conversationId, model: modelRef } = body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "messages is required" }, { status: 400 });
  }
  if (typeof modelRef !== "string" || modelRef.length === 0) {
    return Response.json({ error: "model is required" }, { status: 400 });
  }

  const settings = await getAppSettings();

  let model;
  try {
    model = resolveModelFromRef(modelRef, settings);
  } catch (error) {
    if (error instanceof ProviderConfigError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const targetConversationId =
    typeof conversationId === "string" && conversationId.length > 0
      ? conversationId
      : randomUUID();

  const stream = createUIMessageStream<UIMessage>({
    originalMessages: messages,
    async execute({ writer }) {
      const attachments = attachmentsOf(messages);
      const instructions = attachments.length
        ? `${SYSTEM_PROMPT}\n\nAttached files this turn: ${attachments.join(", ")}. Use the read_uploaded_file tool with the exact filename to read them when relevant.`
        : SYSTEM_PROMPT;

      const mcpTools = await buildMcpTools().catch(error => {
        console.error(
          "MCP tools unavailable:",
          error instanceof Error ? error.message : error,
        );
        return {};
      });

      const result = streamText({
        model,
        instructions,
        messages: await convertToModelMessages(messages),
        tools: { ...buildTools(), ...mcpTools },
        stopWhen: stepCountIs(10),
      });
      writer.merge(
        toUIMessageStream({
          stream: result.stream,
          sendReasoning: true,
          onError: describeError,
        }),
      );
    },
    onError: error => describeError(error),
    onEnd: async ({ messages: allMessages }) => {
      try {
        await persistConversation(targetConversationId, modelRef, allMessages);
      } catch (error) {
        console.error("Failed to persist conversation:", error);
      }
    },
  });

  return createUIMessageStreamResponse({ stream });
}
