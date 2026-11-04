"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { McpSection } from "@/components/chat/mcp-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PROVIDERS } from "@/lib/providers/registry-meta";
import type { MaskedSettings } from "@/types/api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: MaskedSettings | null;
  onSaved: (settings: MaskedSettings) => void;
};

type KeyForm = Record<string, { apiKey: string; clear: boolean }>;

function initialKeyForm(): KeyForm {
  const form: KeyForm = {};
  for (const p of PROVIDERS) form[p.id] = { apiKey: "", clear: false };
  return form;
}

function SettingsForm({
  settings,
  onSaved,
  onDone,
}: {
  settings: MaskedSettings | null;
  onSaved: (settings: MaskedSettings) => void;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [keys, setKeys] = useState<KeyForm>(initialKeyForm);
  const [customName, setCustomName] = useState(
    settings?.providers.custom?.name ?? "",
  );
  const [customURL, setCustomURL] = useState(
    settings?.providers.custom?.baseURL ?? "",
  );
  const [customKey, setCustomKey] = useState("");

  const save = async () => {
    setSaving(true);
    try {
      const providers: Record<
        string,
        { apiKey?: string | null; baseURL?: string; name?: string } | null
      > = {};

      for (const p of PROVIDERS.filter(x => x.needsKey)) {
        const form = keys[p.id];
        if (!form) continue;
        if (form.clear) providers[p.id] = null;
        else if (form.apiKey.trim()) providers[p.id] = { apiKey: form.apiKey };
      }

      if (customURL.trim() || customName.trim() || customKey.trim()) {
        providers.custom = {
          baseURL: customURL.trim() || undefined,
          name: customName.trim() || undefined,
          apiKey: customKey.trim() || undefined,
        };
      }

      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providers }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Save failed");
      const next = (await res.json()) as MaskedSettings;
      onSaved(next);
      toast.success("Settings saved");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const masked = settings?.providers ?? {};

  return (
    <div className="space-y-6 px-4 pb-8">
      <div className="space-y-4">
        <h4 className="text-sm font-medium">Provider API keys</h4>
        {PROVIDERS.filter(p => p.needsKey).map(p => {
          const form = keys[p.id] ?? { apiKey: "", clear: false };
          const isSet = Boolean(masked[p.id]?.apiKeySet && !form.clear);
          return (
            <div key={p.id} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor={`key-${p.id}`}>{p.label}</Label>
                {isSet && (
                  <button
                    type="button"
                    onClick={() =>
                      setKeys(prev => ({
                        ...prev,
                        [p.id]: { apiKey: "", clear: true },
                      }))
                    }
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>
              <Input
                id={`key-${p.id}`}
                type="password"
                autoComplete="off"
                placeholder={
                  isSet ? "•••••••••• (saved)" : `Enter ${p.label} API key`
                }
                value={form.apiKey}
                disabled={form.clear}
                onChange={e =>
                  setKeys(prev => ({
                    ...prev,
                    [p.id]: { apiKey: e.target.value, clear: false },
                  }))
                }
              />
              {!isSet && !form.clear && p.envKey && (
                <p className="text-[11px] text-muted-foreground">
                  Falls back to ${p.envKey} if set.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <Separator />

      <div className="space-y-3">
        <h4 className="text-sm font-medium">
          Custom OpenAI-compatible endpoint
        </h4>
        <div className="space-y-1.5">
          <Label htmlFor="custom-name">Display name</Label>
          <Input
            id="custom-name"
            placeholder="e.g. Together, Groq, local gateway"
            value={customName}
            onChange={e => setCustomName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="custom-url">Base URL</Label>
          <Input
            id="custom-url"
            placeholder="https://api.example.com/v1"
            value={customURL}
            onChange={e => setCustomURL(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="custom-key">API key (optional)</Label>
          <Input
            id="custom-key"
            type="password"
            autoComplete="off"
            placeholder="••••••••"
            value={customKey}
            onChange={e => setCustomKey(e.target.value)}
          />
        </div>
      </div>

      <Separator />

      <McpSection />

      <Button className="w-full" onClick={save} disabled={saving}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save settings
      </Button>
    </div>
  );
}

export function SettingsSheet({
  open,
  onOpenChange,
  settings,
  onSaved,
}: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription>
            Keys are stored locally on this machine and sent only to their
            provider.
          </SheetDescription>
        </SheetHeader>

        {open && (
          <SettingsForm
            key={settings ? JSON.stringify(settings) : "loading"}
            settings={settings}
            onSaved={onSaved}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
