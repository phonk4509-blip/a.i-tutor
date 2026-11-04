"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PROVIDERS, parseModelRef } from "@/lib/providers/registry-meta";
import type { ProviderModelList } from "@/types/api";

type Props = {
  value: string;
  onChange: (model: string) => void;
  onOpenSettings: () => void;
};

type GroupState = {
  loading: boolean;
  models: string[];
  error?: string;
};

export function ModelPicker({ value, onChange, onOpenSettings }: Props) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<Record<string, GroupState>>({});
  const [customId, setCustomId] = useState("");
  const [customProvider, setCustomProvider] = useState<string>(
    parseModelRef(value)?.provider ?? "openai",
  );

  const parsed = parseModelRef(value);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const load = async () => {
      for (const p of PROVIDERS) {
        if (cancelled) return;
        setGroups(prev => ({
          ...prev,
          [p.id]: { loading: true, models: prev[p.id]?.models ?? [] },
        }));
        try {
          const res = await fetch(`/api/models?provider=${p.id}`);
          const data = (await res.json()) as ProviderModelList;
          if (cancelled) return;
          setGroups(prev => ({
            ...prev,
            [p.id]: {
              loading: false,
              models: data.models ?? [],
              error: data.error,
            },
          }));
        } catch (error) {
          if (cancelled) return;
          setGroups(prev => ({
            ...prev,
            [p.id]: {
              loading: false,
              models: prev[p.id]?.models ?? [],
              error: error instanceof Error ? error.message : "Failed to load",
            },
          }));
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const groupsToRender = useMemo(() => PROVIDERS, []);

  const select = (model: string) => {
    onChange(model);
    setOpen(false);
    setCustomId("");
  };

  const submitCustom = () => {
    const id = customId.trim();
    if (!id) return;
    select(`${customProvider}:${id}`);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="max-w-[260px] gap-1.5">
          <span className="truncate">
            {parsed ? `${parsed.modelId}` : value || "Select model"}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-h-96 overflow-y-auto">
        {groupsToRender.map((provider, index) => {
          const group = groups[provider.id];
          return (
            <div key={provider.id}>
              {index > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{provider.label}</span>
                {group?.loading && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
              </DropdownMenuLabel>
              <DropdownMenuGroup>
                {group && !group.loading && group.models.length === 0 && (
                  <div className="px-2 py-1.5 text-xs text-muted-foreground">
                    {provider.needsKey
                      ? "Not configured — add an API key in Settings"
                      : "No models found"}
                    {provider.needsKey && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onOpenSettings();
                        }}
                        className="ml-1 text-primary underline underline-offset-2"
                      >
                        Open settings
                      </button>
                    )}
                  </div>
                )}
                {provider.id === "nim" &&
                  group &&
                  !group.loading &&
                  group.models.length > 0 && (
                    <div className="px-2 pb-1 text-[10px] text-muted-foreground">
                      Free tier — ~40 requests/min, no per-token billing
                    </div>
                  )}
                {group?.models.slice(0, 200).map(model => {
                  const ref = `${provider.id}:${model}`;
                  return (
                    <DropdownMenuItem
                      key={ref}
                      onSelect={() => select(ref)}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-mono text-xs">{model}</span>
                      {value === ref && <Check className="h-3.5 w-3.5" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
            </div>
          );
        })}
        <DropdownMenuSeparator />
        <div className="p-2">
          <DropdownMenuLabel className="px-0 text-xs text-muted-foreground">
            Use a custom model ID
          </DropdownMenuLabel>
          <div className="mt-1.5 flex gap-1.5">
            <select
              value={customProvider}
              onChange={e => setCustomProvider(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              {PROVIDERS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </select>
            <Input
              value={customId}
              onChange={e => setCustomId(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitCustom();
                }
              }}
              placeholder="model-id"
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="h-8 w-8"
              onClick={submitCustom}
              disabled={!customId.trim()}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
