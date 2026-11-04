"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  Film,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AnimationPlayer } from "@/components/chat/animation-player";
import type { AnimationMeta } from "@/lib/animations";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const CODE_PRESETS = [
  {
    name: "Binary Search",
    lang: "typescript",
    style: "binary-search" as const,
    code: `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
  },
  {
    name: "Bubble Sort",
    lang: "typescript",
    style: "sorting" as const,
    code: `function bubbleSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
      }
    }
  }
  return arr;
}`,
  },
  {
    name: "Call Stack (Recursion)",
    lang: "typescript",
    style: "callstack" as const,
    code: `function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}`,
  },
  {
    name: "Event Loop & Tasks",
    lang: "javascript",
    style: "pipeline" as const,
    code: `console.log("1: Synchronous call");
setTimeout(() => console.log("4: Macrotask Queue"), 0);
Promise.resolve().then(() => console.log("3: Microtask Queue"));
console.log("2: Synchronous finish");`,
  },
];

const IDEA_CHIPS = [
  "Binary search algorithm visualizer",
  "Sorting quicksort partition stepper",
  "Cyberpunk neon sign saying OPEN",
  "Matrix green digital code rain",
  "How a database SQL query and index works",
  "Cosmic galaxy particles drifting",
];

export function AnimationsDialog({ open, onOpenChange }: Props) {
  const [tab, setTab] = useState<"code" | "ideas">("code");
  const [animations, setAnimations] = useState<AnimationMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Code to animation state
  const [code, setCode] = useState(CODE_PRESETS[0].code);
  const [codeTitle, setCodeTitle] = useState(CODE_PRESETS[0].name);
  const [codeLang, setCodeLang] = useState(CODE_PRESETS[0].lang);
  const [codeStyle, setCodeStyle] = useState<
    "stepper" | "sorting" | "binary-search" | "pipeline" | "tree" | "callstack"
  >("binary-search");

  // Idea state
  const [idea, setIdea] = useState("");
  const [generating, setGenerating] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/animations");
      if (!res.ok) return;
      const data = (await res.json()) as { animations: AnimationMeta[] };
      setAnimations(data.animations);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [open, refresh]);

  const generateFromIdea = async (ideaText?: string) => {
    const targetIdea = (ideaText ?? idea).trim();
    if (!targetIdea || generating) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/animations/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idea: targetIdea }),
      });
      const data = (await res.json()) as AnimationMeta & {
        url?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      toast.success(`Created: ${data.name}`);
      setIdea("");
      await refresh();
      setExpandedId(data.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const generateFromCode = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode || generating) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/animations/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          title: codeTitle.trim() || "Code Stepper Visualizer",
          language: codeLang,
          style: codeStyle,
        }),
      });
      const data = (await res.json()) as AnimationMeta & {
        url?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Code animation generation failed");
      toast.success(`Synthesized animation: ${data.name}`);
      await refresh();
      setExpandedId(data.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/animations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setAnimations(prev => prev.filter(a => a.id !== id));
      if (expandedId === id) setExpandedId(null);
      toast.success("Animation deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = animations.filter(a =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="pb-3 border-b border-border/60">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2.5 text-base md:text-lg">
              <div className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-500 border border-sky-500/20">
                <Code2 className="h-4 w-4" />
              </div>
              Code & Animation Studio
            </DialogTitle>
            <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-muted/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab("code")}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  tab === "code"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Code to Animation
              </button>
              <button
                type="button"
                onClick={() => setTab("ideas")}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  tab === "ideas"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Scenes & Prompts
              </button>
            </div>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Turn algorithms, functions, and logic into self-contained HTML/Canvas animations with live execution steppers.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1">
          {tab === "code" ? (
            <form onSubmit={generateFromCode} className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4">
              <div>
                <label className="text-xs font-semibold text-foreground/80 mb-1.5 block">
                  Quick Algorithm Presets:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CODE_PRESETS.map(p => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setCode(p.code);
                        setCodeTitle(p.name);
                        setCodeLang(p.lang);
                        setCodeStyle(p.style);
                      }}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                        codeTitle === p.name
                          ? "border-sky-500/50 bg-sky-500/15 text-sky-500"
                          : "border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-muted-foreground mb-1 block">
                    Animation Title
                  </label>
                  <Input
                    value={codeTitle}
                    onChange={e => setCodeTitle(e.target.value)}
                    placeholder="e.g. Binary Search Visualizer"
                    className="h-8 text-xs bg-card"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-muted-foreground mb-1 block">
                    Language
                  </label>
                  <div className="flex gap-1">
                    {(["typescript", "python", "javascript", "sql"] as const).map(l => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setCodeLang(l)}
                        className={`flex-1 rounded-md border py-1 text-[11px] font-mono capitalize transition-colors ${
                          codeLang === l
                            ? "border-foreground/40 bg-foreground text-background font-semibold"
                            : "border-border/60 bg-card text-muted-foreground hover:bg-accent"
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Algorithm / Function Code
                  </label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {code.split("\n").length} lines
                  </span>
                </div>
                <Textarea
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  rows={6}
                  placeholder="Paste algorithm or function code here..."
                  className="font-mono text-xs bg-slate-950 text-slate-100 border-border/80 resize-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-muted-foreground">
                  Generates full Canvas animation with stepped execution cursor & sound.
                </span>
                <Button
                  type="submit"
                  size="sm"
                  disabled={generating || !code.trim()}
                  className="gap-1.5 active:scale-[0.98] font-medium"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  Synthesize Code Animation
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4">
              <label className="text-xs font-semibold text-foreground/80 block">
                Quick Scene Ideas:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {IDEA_CHIPS.map(chip => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setIdea(chip);
                      void generateFromIdea(chip);
                    }}
                    className="rounded-full border border-border/70 bg-card px-3 py-1 text-xs text-muted-foreground transition-all duration-150 hover:border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-500 active:scale-[0.98]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  void generateFromIdea();
                }}
                className="flex items-center gap-2 pt-2"
              >
                <Input
                  value={idea}
                  onChange={e => setIdea(e.target.value)}
                  placeholder='Describe a scene — "quicksort partition bars", "neon sign saying READY"'
                  maxLength={300}
                  disabled={generating}
                  className="flex-1 bg-card text-xs h-9"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={generating || !idea.trim()}
                  className="active:scale-[0.98] h-9"
                >
                  {generating ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Generate
                </Button>
              </form>
            </div>
          )}

          {/* Saved Animations Section */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-muted-foreground" />
                <h4 className="text-xs font-semibold tracking-tight uppercase text-muted-foreground">
                  Saved Animations ({animations.length})
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-3 w-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search saved..."
                    className="h-7 w-40 text-xs pl-7 bg-card"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs active:scale-[0.98]"
                  onClick={() => void refresh()}
                  disabled={loading}
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loading ? "animate-spin" : ""}`}
                  />
                  <span className="sr-only">Refresh</span>
                </Button>
              </div>
            </div>

            <ScrollArea className="max-h-[320px] min-h-[140px] rounded-xl border border-border/80 bg-card">
              {filtered.length === 0 ? (
                <div className="flex h-[140px] flex-col items-center justify-center gap-1.5 text-muted-foreground">
                  <Code2 className="h-6 w-6 text-muted-foreground/60" />
                  <p className="text-xs">
                    {searchQuery
                      ? "No animations match your filter."
                      : "No animations saved yet. Synthesize code or generate a scene above!"}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {filtered.map(a => (
                    <li key={a.id} className="transition-colors hover:bg-muted/20">
                      <div className="flex items-center gap-2 px-3.5 py-2.5">
                        <button
                          type="button"
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left active:scale-[0.99]"
                          onClick={() =>
                            setExpandedId(prev => (prev === a.id ? null : a.id))
                          }
                        >
                          {expandedId === a.id ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <Play className="h-3 w-3 fill-current" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs md:text-sm font-medium" title={a.name}>
                              {a.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono">
                              {new Date(a.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-xs active:scale-[0.98]"
                          asChild
                        >
                          <a
                            href={`/api/animations/${a.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Open
                          </a>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive active:scale-[0.98]"
                          disabled={busyId === a.id}
                          onClick={() => void remove(a.id)}
                          title="Delete animation"
                        >
                          {busyId === a.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                      {expandedId === a.id && (
                        <div className="px-3.5 pb-3.5 pt-1">
                          <AnimationPlayer id={a.id} name={a.name} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
