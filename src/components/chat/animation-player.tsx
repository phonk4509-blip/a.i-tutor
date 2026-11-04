"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Film, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Props = {
  id: string;
  name?: string;
};

export function AnimationPlayer({ id, name }: Props) {
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const src = `/api/animations/${id}`;

  const copyEmbed = async () => {
    const embedHtml = `<iframe src="${window.location.origin}${src}" width="800" height="450" frameborder="0" allow="autoplay; fullscreen" sandbox="allow-scripts allow-pointer-lock allow-fullscreen"></iframe>`;
    try {
      await navigator.clipboard.writeText(embedHtml);
      setCopied(true);
      toast.success("Iframe embed code copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy embed code");
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm transition-all duration-200 ${
        isFullscreen
          ? "fixed inset-4 z-50 flex flex-col bg-background/95 backdrop-blur shadow-2xl"
          : "mb-3"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-3 py-2 text-sm backdrop-blur">
        <div className="flex size-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-500">
          <Film className="h-3.5 w-3.5 shrink-0" />
        </div>
        <span className="min-w-0 flex-1 truncate font-medium text-xs md:text-sm">
          {name || "Animation"}
        </span>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 active:scale-[0.98]"
            onClick={copyEmbed}
            title="Copy embed code"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="sr-only">Copy embed</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 active:scale-[0.98]"
            onClick={() => setReloadKey(k => k + 1)}
            title="Restart animation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="sr-only">Restart animation</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 active:scale-[0.98]"
            onClick={() => setIsFullscreen(f => !f)}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="sr-only">Toggle fullscreen</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 active:scale-[0.98]"
            asChild
            title="Open in new tab"
          >
            <a href={src} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="sr-only">Open animation in new tab</span>
            </a>
          </Button>
        </div>
      </div>

      <iframe
        key={reloadKey}
        src={src}
        title={name || "Animation preview"}
        sandbox="allow-scripts allow-pointer-lock allow-fullscreen"
        allow="autoplay; fullscreen; pointer-lock"
        className={`w-full border-0 bg-slate-950 transition-all ${
          isFullscreen ? "flex-1" : "aspect-video"
        }`}
      />
    </div>
  );
}
