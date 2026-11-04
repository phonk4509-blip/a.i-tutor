"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Database,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { UploadedDoc } from "@/lib/files";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Stats = { documents: number; chunks: number };

function StatusBadge({ status }: { status: string }) {
  if (status === "indexed") {
    return (
      <Badge className="bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/15 dark:text-emerald-400">
        indexed
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge variant="destructive" className="bg-destructive/15">
        error
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="text-amber-700 dark:text-amber-400">
      ready
    </Badge>
  );
}

export function KnowledgeDialog({ open, onOpenChange }: Props) {
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [filesRes, statsRes] = await Promise.all([
        fetch("/api/files"),
        fetch("/api/knowledge"),
      ]);
      if (filesRes.ok) {
        const data = (await filesRes.json()) as { documents: UploadedDoc[] };
        setDocs(data.documents);
      }
      if (statsRes.ok) setStats((await statsRes.json()) as Stats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [open, refresh]);

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("files", f);
      const res = await fetch("/api/files", { method: "POST", body: fd });
      const data = (await res.json()) as {
        uploaded?: { filename: string }[];
        errors?: { filename: string; error: string }[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      for (const up of data.uploaded ?? []) {
        toast.success(`Added ${up.filename} — indexing…`);
      }
      for (const err of data.errors ?? []) {
        toast.error(`${err.filename}: ${err.error}`);
      }
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const reindex = async (doc: UploadedDoc) => {
    setBusyId(doc.id);
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: doc.id }),
      });
      const data = (await res.json()) as { chunkCount?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Indexing failed");
      toast.success(`Indexed ${doc.filename} (${data.chunkCount} chunks)`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Indexing failed");
    } finally {
      setBusyId(null);
    }
  };

  const removeDoc = async (doc: UploadedDoc) => {
    setBusyId(doc.id);
    try {
      const res = await fetch(`/api/files?id=${doc.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Deleted ${doc.filename}`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Knowledge base
          </DialogTitle>
          <DialogDescription>
            Uploaded files are extracted and indexed locally (embeddings run on
            this machine). The assistant searches them with the{" "}
            <code className="rounded bg-muted px-1">search_knowledge</code>{" "}
            tool.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            accept=".pdf,.docx,.txt,.md,.csv,.json,.log,.yaml,.yml,.xml,.html,.js,.jsx,.ts,.tsx,.py,.go,.rs,.rb,.php,.sql"
            onChange={e => void upload(e.target.files)}
          />
          <Button
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-3.5 w-3.5" />
            )}
            Upload files
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          {stats && (
            <span className="ml-auto text-xs text-muted-foreground">
              {stats.documents} indexed · {stats.chunks} chunks
            </span>
          )}
        </div>

        <ScrollArea className="max-h-[320px] min-h-[120px] rounded-md border border-border">
          {docs.length === 0 ? (
            <div className="flex h-[120px] flex-col items-center justify-center gap-1 text-muted-foreground">
              <FileText className="h-5 w-5" />
              <p className="text-xs">No files yet — upload some to start.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {docs.map(doc => (
                <li
                  key={doc.id}
                  className="flex items-center gap-2 px-3 py-2.5"
                >
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm" title={doc.filename}>
                      {doc.filename}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(doc.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <StatusBadge status={doc.status} />
                  <div className="flex items-center gap-1">
                    {(doc.status === "ready" || doc.status === "indexed") && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        disabled={busyId === doc.id}
                        onClick={() => void reindex(doc)}
                      >
                        {busyId === doc.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : doc.status === "indexed" ? (
                          "Re-index"
                        ) : (
                          "Index"
                        )}
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      disabled={busyId === doc.id}
                      onClick={() => void removeDoc(doc)}
                      title="Delete file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
