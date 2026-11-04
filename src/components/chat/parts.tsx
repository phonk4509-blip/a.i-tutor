"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Loader2,
  Wrench,
} from "lucide-react";
import { AnimationPlayer } from "@/components/chat/animation-player";

type Part = {
  type: string;
  [key: string]: unknown;
};

function stringOf(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function animationOf(output: unknown): { id: string; name?: string } | null {
  let value: unknown = output;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (value && typeof value === "object") {
    const v = value as { id?: unknown; url?: unknown; name?: unknown };
    if (typeof v.id === "string" && v.id) {
      return {
        id: v.id,
        name: typeof v.name === "string" ? v.name : undefined,
      };
    }
  }
  return null;
}

export function ReasoningPart({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2 rounded-lg border border-border/60 bg-muted/40 text-sm">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center gap-1.5 px-3 py-1.5 text-muted-foreground hover:text-foreground"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
        <span className="text-xs font-medium">Reasoning</span>
      </button>
      {open && (
        <div className="whitespace-pre-wrap border-t border-border/60 px-3 py-2 text-muted-foreground">
          {text}
        </div>
      )}
    </div>
  );
}

export function ToolPart({ part }: { part: Part }) {
  const toolName =
    typeof part.toolName === "string" && part.toolName
      ? part.toolName
      : part.type.replace(/^tool-/, "");
  const state = typeof part.state === "string" ? part.state : "";
  const isError = state === "output-error";
  const isDone = state === "output-available";
  const isRunning = !isDone && !isError;
  const input = stringOf(part.input);
  const output = stringOf(
    isError ? (part.errorText ?? part.output) : part.output,
  );
  const animation =
    !isError &&
    (toolName === "create_animation" ||
      toolName === "create_anime_film" ||
      toolName === "use_motion_board")
      ? animationOf(part.output)
      : null;
  const showDetails = !animation;

  return (
    <div className="mb-3 rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 px-3 py-2 text-sm">
        <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-medium">{toolName}</span>
        {isRunning && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
        )}
        {isDone && <span className="text-xs text-emerald-600">done</span>}
        {isError && (
          <span className="flex items-center gap-1 text-xs text-destructive">
            <AlertTriangle className="h-3 w-3" />
            error
          </span>
        )}
      </div>
      {animation && (
        <div className="px-3">
          <AnimationPlayer id={animation.id} name={animation.name} />
        </div>
      )}
      {showDetails && (input || output) && (
        <div className="max-h-48 overflow-y-auto whitespace-pre-wrap border-t border-border/60 px-3 py-2 font-mono text-xs">
          {input && <div className="text-muted-foreground">in: {input}</div>}
          {output && (
            <div className={isError ? "mt-1 text-destructive" : "mt-1"}>
              {output}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
