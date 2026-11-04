"use client";

import { useEffect, useRef, useState } from "react";
import { Code2, Film, Loader2, Paperclip, Send, Sparkles, Square, X } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type Attachment = { id: string; filename: string };

type Props = {
  status: string;
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
  onOpenAnimations?: () => void;
};

export function Composer({ status, onSend, onStop, onOpenAnimations }: Props) {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("files", f);
      const res = await fetch("/api/files", { method: "POST", body: fd });
      const data = (await res.json()) as {
        uploaded?: Attachment[];
        errors?: { filename: string; error: string }[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      if (data.uploaded?.length) {
        setAttachments(prev => [...prev, ...data.uploaded!]);
        for (const up of data.uploaded) {
          toast.success(`Uploaded ${up.filename}`);
        }
      }
      for (const err of data.errors ?? []) {
        toast.error(`${err.filename}: ${err.error}`);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Upload failed",
      );
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = () => {
    const text = value.trim();
    if (!text || isBusy || uploading) return;
    onSend(text, attachments);
    setValue("");
    setAttachments([]);
    if (ref.current) ref.current.style.height = "auto";
  };

  return (
    <div className="border-t border-border bg-background/95 px-4 py-3 backdrop-blur md:px-6">
      <div className="mx-auto max-w-3xl">
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {attachments.map(a => (
              <Badge
                key={a.id}
                variant="secondary"
                className="max-w-56 gap-1 py-1 pl-2.5 pr-1 font-normal"
              >
                <Paperclip className="h-3 w-3 shrink-0" />
                <span className="truncate">{a.filename}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments(prev =>
                      prev.filter(x => x.id !== a.id),
                    )
                  }
                  className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
                  title="Remove attachment"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        {onOpenAnimations && (
          <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            <button
              type="button"
              onClick={onOpenAnimations}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-all duration-150 hover:border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-500 active:scale-[0.98]"
            >
              <Code2 className="h-3 w-3 text-sky-500" />
              <span>Code to Animation</span>
            </button>
            <button
              type="button"
              onClick={() => setValue("Animate this code step-by-step: \n```\n\n```")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-all duration-150 hover:border-foreground/30 hover:bg-accent hover:text-foreground active:scale-[0.98]"
            >
              <Sparkles className="h-3 w-3 text-amber-500" />
              <span>Animate Code Prompt</span>
            </button>
          </div>
        )}

        <div className="flex items-end gap-2 rounded-2xl border border-border/80 bg-card/95 px-3 py-2 shadow-sm backdrop-blur transition-all duration-150 focus-within:border-foreground/30 focus-within:ring-1 focus-within:ring-foreground/20">
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            accept=".pdf,.docx,.txt,.md,.markdown,.csv,.tsv,.json,.log,.yaml,.yml,.toml,.xml,.html,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.go,.rs,.rb,.php,.sh,.sql,.r,.swift,.kt,.vue,.svelte"
            onChange={e => void handleFiles(e.target.files)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => fileRef.current?.click()}
            disabled={uploading || isBusy}
            title="Attach files"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
          </Button>

          <Textarea
            ref={ref}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder="Message the assistant…"
            className="max-h-[200px] min-h-[40px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
          />

          {isBusy ? (
            <Button
              type="button"
              size="icon"
              variant="secondary"
              onClick={onStop}
              className="h-9 w-9 shrink-0 rounded-full"
              title="Stop"
            >
              {status === "submitted" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Square className="h-3.5 w-3.5" />
              )}
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              onClick={submit}
              disabled={!value.trim() || uploading}
              className="h-9 w-9 shrink-0 rounded-full"
              title="Send"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}
