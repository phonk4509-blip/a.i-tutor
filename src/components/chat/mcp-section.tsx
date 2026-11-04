"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, Plug, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type McpServer = {
  id: string;
  name: string;
  transport: "stdio" | "http";
  command: string | null;
  args: string[] | null;
  url: string | null;
  env: Record<string, string> | null;
  enabled: boolean;
};

type TestResult = { ok: boolean; tools: string[]; error?: string } | null;

const emptyForm = {
  name: "",
  transport: "stdio" as "stdio" | "http",
  command: "",
  argsText: "",
  url: "",
  envText: "",
  enabled: true,
};

function envToText(env: Record<string, string> | null): string {
  if (!env) return "";
  return Object.entries(env)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
}

function textToEnv(text: string): Record<string, string> | null {
  const env: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return Object.keys(env).length > 0 ? env : null;
}

export function McpSection() {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    id: string;
    result: TestResult;
  } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mcp");
      if (!res.ok) throw new Error("Failed to load connectors");
      const data = (await res.json()) as { servers: McpServer[] };
      setServers(data.servers);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load connectors",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setTestResult(null);
  };

  const startEdit = (server: McpServer) => {
    setEditingId(server.id);
    setForm({
      name: server.name,
      transport: server.transport,
      command: server.command ?? "",
      argsText: (server.args ?? []).join("\n"),
      url: server.url ?? "",
      envText: envToText(server.env),
      enabled: server.enabled,
    });
    setTestResult(null);
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    transport: form.transport,
    command: form.transport === "stdio" ? form.command.trim() : null,
    args:
      form.transport === "stdio"
        ? form.argsText
            .split("\n")
            .map(a => a.trim())
            .filter(Boolean)
        : null,
    url: form.transport === "http" ? form.url.trim() : null,
    env: textToEnv(form.envText),
    enabled: form.enabled,
  });

  const testForm = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", config: buildPayload() }),
      });
      const result = (await res.json()) as TestResult;
      setTestResult({ id: editingId ?? "new", result });
      if (result?.ok) {
        toast.success(`Connected — ${result.tools.length} tools found`);
      } else {
        toast.error(result?.error ?? "Connection failed");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Test failed");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (form.transport === "stdio" && !form.command.trim()) {
      toast.error("Command is required for stdio");
      return;
    }
    if (form.transport === "http" && !form.url.trim()) {
      toast.error("URL is required for HTTP");
      return;
    }
    setBusy(true);
    try {
      const payload = buildPayload();
      const res = await fetch("/api/mcp", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      toast.success(editingId ? "Connector updated" : "Connector added");
      resetForm();
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const testExisting = async (server: McpServer) => {
    setTestingId(server.id);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          config: {
            name: server.name,
            transport: server.transport,
            command: server.command,
            args: server.args,
            url: server.url,
            env: server.env,
          },
        }),
      });
      const result = (await res.json()) as TestResult;
      setTestResult({ id: server.id, result });
      if (result?.ok) {
        toast.success(`Connected — ${result.tools.length} tools found`);
      } else {
        toast.error(result?.error ?? "Connection failed");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Test failed");
    } finally {
      setTestingId(null);
    }
  };

  const remove = async (server: McpServer) => {
    try {
      const res = await fetch(`/api/mcp?id=${server.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Removed ${server.name}`);
      if (editingId === server.id) resetForm();
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    }
  };

  const toggle = async (server: McpServer, enabled: boolean) => {
    try {
      const res = await fetch("/api/mcp", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: server.id,
          name: server.name,
          transport: server.transport,
          command: server.command,
          args: server.args,
          url: server.url,
          env: server.env,
          enabled,
        }),
      });
      if (!res.ok) throw new Error("Update failed");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-medium">MCP connectors</h4>
        <p className="text-[11px] text-muted-foreground">
          Connect Model Context Protocol servers (stdio command or HTTP URL).
          Their tools appear in chat automatically.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading connectors…
        </div>
      ) : servers.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
          No connectors yet. Add one below — e.g. the filesystem server:{" "}
          <code>npx -y @modelcontextprotocol/server-filesystem C:/</code>
        </p>
      ) : (
        <ul className="space-y-2">
          {servers.map(server => (
            <li
              key={server.id}
              className="rounded-lg border border-border px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium">
                      {server.name}
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      {server.transport}
                    </Badge>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {server.transport === "http"
                      ? server.url
                      : `${server.command ?? ""} ${(server.args ?? []).join(" ")}`.trim()}
                  </p>
                </div>
                <Switch
                  checked={server.enabled}
                  onCheckedChange={checked => void toggle(server, checked)}
                />
              </div>
              <div className="mt-2 flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 px-2 text-xs"
                  disabled={testingId === server.id}
                  onClick={() => void testExisting(server)}
                >
                  {testingId === server.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Plug className="h-3 w-3" />
                  )}
                  Test
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-xs"
                  onClick={() => startEdit(server)}
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                  onClick={() => void remove(server)}
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </Button>
                {testResult?.id === server.id && testResult.result && (
                  <span
                    className={`ml-auto truncate text-[11px] ${
                      testResult.result.ok
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive"
                    }`}
                    title={
                      testResult.result.ok
                        ? testResult.result.tools.join(", ")
                        : testResult.result.error
                    }
                  >
                    {testResult.result.ok
                      ? `${testResult.result.ok ? testResult.result.tools.length : 0} tools`
                      : "failed"}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {editingId ? "Edit connector" : "New connector"}
          </h5>
          {editingId && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 gap-1 px-2 text-xs"
              onClick={resetForm}
            >
              <X className="h-3 w-3" />
              Cancel
            </Button>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="mcp-name">Name</Label>
          <Input
            id="mcp-name"
            placeholder="e.g. filesystem"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Transport</Label>
          <Select
            value={form.transport}
            onValueChange={v =>
              setForm(f => ({ ...f, transport: v as "stdio" | "http" }))
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stdio">stdio (local command)</SelectItem>
              <SelectItem value="http">HTTP (streamable URL)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {form.transport === "stdio" ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="mcp-command">Command</Label>
              <Input
                id="mcp-command"
                placeholder="npx"
                value={form.command}
                onChange={e =>
                  setForm(f => ({ ...f, command: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mcp-args">Arguments (one per line)</Label>
              <Textarea
                id="mcp-args"
                rows={3}
                placeholder={"-y\n@modelcontextprotocol/server-filesystem\nC:/"}
                value={form.argsText}
                onChange={e =>
                  setForm(f => ({ ...f, argsText: e.target.value }))
                }
              />
            </div>
          </>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="mcp-url">Server URL</Label>
            <Input
              id="mcp-url"
              placeholder="https://example.com/mcp"
              value={form.url}
              onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="mcp-env">
            {form.transport === "stdio"
              ? "Environment variables (one per line, KEY=value)"
              : "HTTP headers (one per line, Name=value)"}
          </Label>
          <Textarea
            id="mcp-env"
            rows={2}
            placeholder="API_KEY=..."
            value={form.envText}
            onChange={e => setForm(f => ({ ...f, envText: e.target.value }))}
          />
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={form.enabled}
            onCheckedChange={checked =>
              setForm(f => ({ ...f, enabled: checked }))
            }
          />
          <Label className="text-xs text-muted-foreground">
            Enabled (tools available in chat)
          </Label>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            disabled={busy}
            onClick={() => void testForm()}
          >
            {busy ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plug className="mr-1.5 h-3.5 w-3.5" />
            )}
            Test
          </Button>
          <Button
            size="sm"
            className="flex-1"
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="mr-1.5 h-3.5 w-3.5" />
            )}
            {editingId ? "Save changes" : "Add connector"}
          </Button>
        </div>
      </div>
    </div>
  );
}
