"use client";

import { useEffect, useRef } from "react";
import type { UIMessage } from "ai";
import { Paperclip } from "lucide-react";
import { Markdown } from "@/components/chat/markdown";
import { ReasoningPart, ToolPart } from "@/components/chat/parts";

type Props = {
  messages: UIMessage[];
  status: string;
  onSuggestion?: (text: string) => void;
};

const SUGGESTIONS = [
  "Animate binary search algorithm with pointers and array cards",
  "Visualize how the JavaScript event loop handles microtasks",
  "Create an animated code stepper for quicksort partitioning",
  "Show me an animated client-server API request pipeline",
];

function AssistantMessage({
  message,
  isStreaming,
}: {
  message: UIMessage;
  isStreaming: boolean;
}) {
  const text = message.parts
    .filter(p => p.type === "text")
    .map(p => (p as { text: string }).text)
    .join("");

  return (
    <div className="group px-4 md:px-6 py-3">
      <div className="mx-auto max-w-3xl">
        {message.parts.map((part, index) => {
          if (part.type === "text") return null;
          if (part.type === "reasoning") {
            return (
              <ReasoningPart
                key={`${message.id}-${index}`}
                text={(part as { text: string }).text}
              />
            );
          }
          if (part.type.startsWith("tool-")) {
            return (
              <ToolPart
                key={`${message.id}-${index}`}
                part={part as unknown as Parameters<typeof ToolPart>[0]["part"]}
              />
            );
          }
          return null;
        })}
        {text.length > 0 && <Markdown content={text} />}
        {isStreaming && text.length === 0 && (
          <div className="flex items-center gap-1.5 py-1 text-muted-foreground">
            <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.2s]" />
            <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.1s]" />
            <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-current" />
          </div>
        )}
        {isStreaming && text.length > 0 && (
          <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-foreground/70 align-middle" />
        )}
      </div>
    </div>
  );
}

function UserMessage({ message }: { message: UIMessage }) {
  const text = message.parts
    .filter(p => p.type === "text")
    .map(p => (p as { text: string }).text)
    .join("");
  const filenames = message.parts.flatMap(p => {
    if (p.type !== "data-attachments") return [];
    const data = (p as { data?: { filenames?: unknown } }).data;
    return Array.isArray(data?.filenames)
      ? data.filenames.filter((f): f is string => typeof f === "string")
      : [];
  });

  return (
    <div className="group px-4 md:px-6 py-3">
      <div className="mx-auto flex max-w-3xl flex-col items-end gap-1.5">
        {filenames.length > 0 && (
          <div className="flex max-w-[85%] flex-wrap justify-end gap-1.5">
            {filenames.map((f, i) => (
              <span
                key={`${f}-${i}`}
                className="flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
              >
                <Paperclip className="h-3 w-3" />
                <span className="max-w-40 truncate">{f}</span>
              </span>
            ))}
          </div>
        )}
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          {text}
        </div>
      </div>
    </div>
  );
}

export function MessageList({ messages, status, onSuggestion }: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  const isStreaming = status === "submitted" || status === "streaming";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-foreground text-lg font-bold font-mono text-background shadow-md">
            A
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Universal AI & Animation Assistant
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Multi-model intelligence, MCP integrations, local RAG knowledge, and instant code-to-animation synthesis.
          </p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => onSuggestion?.(s)}
                className="rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition-all duration-150 hover:bg-accent/80 hover:border-foreground/20 hover:shadow-sm active:scale-[0.98]"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const last = messages[messages.length - 1];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col py-4">
        {messages.map(message =>
          message.role === "user" ? (
            <UserMessage key={message.id} message={message} />
          ) : (
            <AssistantMessage
              key={message.id}
              message={message}
              isStreaming={isStreaming && last.id === message.id}
            />
          ),
        )}
        <div ref={endRef} className="h-4" />
      </div>
    </div>
  );
}
