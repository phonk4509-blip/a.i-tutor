"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { GraduationCap, Menu, MessageSquare, Settings, SquarePen } from "lucide-react";
import { toast } from "sonner";
import { ClassroomView } from "@/components/classroom/classroom-view";
import { Composer, type Attachment } from "@/components/chat/composer";
import { AnimationsDialog } from "@/components/chat/animations-dialog";
import { KnowledgeDialog } from "@/components/chat/knowledge-dialog";
import { MessageList } from "@/components/chat/message-list";
import { ModelPicker } from "@/components/chat/model-picker";
import { SettingsSheet } from "@/components/chat/settings-sheet";
import { Sidebar } from "@/components/chat/sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { PROVIDERS, parseModelRef } from "@/lib/providers/registry-meta";
import type {
  ConversationSummary,
  MaskedSettings,
} from "@/types/api";

const DEFAULT_MODEL = "openai:gpt-5.2";

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

export function ChatApp() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [settings, setSettings] = useState<MaskedSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);
  const [animationsOpen, setAnimationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [classroomMode, setClassroomMode] = useState(false);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    [],
  );

  const {
    messages,
    sendMessage,
    setMessages,
    status,
    error,
    stop,
    regenerate,
  } = useChat({
    transport,
    onFinish: () => {
      void refreshConversations();
    },
    onError: e => {
      console.error("chat error", e);
    },
  });

  const refreshConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) return;
      const data = (await res.json()) as { conversations: ConversationSummary[] };
      setConversations(data.conversations);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshConversations();
    void (async () => {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) return;
        const s = (await res.json()) as MaskedSettings;
        setSettings(s);
        if (s.defaultModel) setModel(s.defaultModel);
      } catch {
        // ignore
      }
    })();
  }, [refreshConversations]);

  const saveDefaultModel = useCallback(async (next: string) => {
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultModel: next }),
      });
    } catch {
      // non-critical
    }
  }, []);

  const handleModelChange = useCallback(
    (next: string) => {
      setModel(next);
      void saveDefaultModel(next);
      if (activeId) {
        void fetch(`/api/conversations/${activeId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: next }),
        }).then(() => {
          setConversations(prev =>
            prev.map(c => (c.id === activeId ? { ...c, model: next } : c)),
          );
        });
      }
    },
    [activeId, saveDefaultModel],
  );

  const validateModel = useCallback(
    (modelRef: string): boolean => {
      const parsed = parseModelRef(modelRef);
      if (!parsed) {
        toast.error("Pick a model first.");
        return false;
      }
      const meta = PROVIDERS.find(p => p.id === parsed.provider);
      if (meta?.needsKey && !settings?.providers[parsed.provider]?.apiKeySet) {
        toast.error(
          `No API key for ${meta.label} — add one in Settings.`,
        );
        setSettingsOpen(true);
        return false;
      }
      if (
        parsed.provider === "custom" &&
        !settings?.providers.custom?.baseURL
      ) {
        toast.error("Configure the custom endpoint in Settings first.");
        setSettingsOpen(true);
        return false;
      }
      return true;
    },
    [settings],
  );

  const handleSend = useCallback(
    (text: string, attachments: Attachment[] = []) => {
      if (!validateModel(model)) return;
      const id = activeId ?? crypto.randomUUID();
      if (!activeId) {
        setActiveId(id);
        setConversations(prev => [
          {
            id,
            title: "New chat",
            model,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          ...prev,
        ]);
      }
      const parts: UIMessage["parts"] = [
        { type: "text", text },
        ...(attachments.length > 0
          ? [
              {
                type: "data-attachments",
                data: { filenames: attachments.map(a => a.filename) },
              } as UIMessage["parts"][number],
            ]
          : []),
      ];
      sendMessage(
        { parts },
        { body: { conversationId: id, model } },
      );
    },
    [activeId, model, sendMessage, validateModel],
  );

  const handleRegenerate = useCallback(() => {
    if (!validateModel(model)) return;
    regenerate({
      body: {
        conversationId: activeId ?? undefined,
        model,
      },
    } as Parameters<typeof regenerate>[0]);
  }, [activeId, model, regenerate, validateModel]);

  const handleNewChat = useCallback(async () => {
    if (status === "streaming" || status === "submitted") await stop();
    setActiveId(null);
    setMessages([]);
  }, [setMessages, status, stop]);

  const handleSelect = useCallback(
    async (id: string) => {
      if (id === activeId) {
        setMobileNavOpen(false);
        return;
      }
      if (status === "streaming" || status === "submitted") await stop();
      setLoadingConversation(true);
      setMobileNavOpen(false);
      try {
        const res = await fetch(`/api/conversations/${id}`);
        if (!res.ok) throw new Error("Failed to load conversation");
        const data = (await res.json()) as {
          conversation: ConversationSummary & { messages: UIMessage[] };
        };
        setActiveId(id);
        setMessages(data.conversation.messages);
        if (data.conversation.model) setModel(data.conversation.model);
      } catch (err) {
        toast.error(errorMessage(err));
      } finally {
        setLoadingConversation(false);
      }
    },
    [activeId, setMessages, status, stop],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await fetch(`/api/conversations/${id}`, { method: "DELETE" });
        setConversations(prev => prev.filter(c => c.id !== id));
        if (id === activeId) {
          setActiveId(null);
          setMessages([]);
        }
        toast.success("Conversation deleted");
      } catch {
        toast.error("Failed to delete conversation");
      }
    },
    [activeId, setMessages],
  );

  const sidebar = (
    <Sidebar
      conversations={conversations}
      activeId={activeId}
      onSelect={handleSelect}
      onNew={() => {
        void handleNewChat();
        setMobileNavOpen(false);
      }}
      onDelete={handleDelete}
      onOpenSettings={() => setSettingsOpen(true)}
      onOpenKnowledge={() => {
        setKnowledgeOpen(true);
        setMobileNavOpen(false);
      }}
      onOpenAnimations={() => {
        setAnimationsOpen(true);
        setMobileNavOpen(false);
      }}
    />
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <div className="hidden md:flex">{sidebar}</div>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Conversations</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 border-b border-border px-3 md:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu className="h-4 w-4" />
            <span className="sr-only">Open menu</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => void handleNewChat()}
          >
            <SquarePen className="h-4 w-4" />
            <span className="sr-only">New chat</span>
          </Button>

          <ModelPicker
            value={model}
            onChange={handleModelChange}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="ml-2 inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setClassroomMode(false)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                !classroomMode
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="size-3.5" />
              <span className="hidden sm:inline">Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setClassroomMode(true)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                classroomMode
                  ? "bg-sky-500/20 text-sky-400 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <GraduationCap className="size-3.5" />
              <span className="hidden sm:inline">Live Classroom</span>
            </button>
          </div>

          <div className="flex-1" />

          {loadingConversation && (
            <span className="text-xs text-muted-foreground">Loading…</span>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSettingsOpen(true)}
            title="Settings"
          >
            <Settings className="h-4 w-4" />
            <span className="sr-only">Settings</span>
          </Button>
        </header>

        {error && (
          <div className="flex items-center justify-between gap-3 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            <span className="truncate">{errorMessage(error)}</span>
            <button
              type="button"
              className="shrink-0 font-medium underline underline-offset-2"
              onClick={handleRegenerate}
            >
              Retry
            </button>
          </div>
        )}

        {classroomMode ? (
          <ClassroomView model={model} />
        ) : (
          <>
            <MessageList
              messages={messages}
              status={status}
              onSuggestion={s => handleSend(s, [])}
            />

            <Composer
              status={status}
              onSend={handleSend}
              onStop={() => void stop()}
              onOpenAnimations={() => setAnimationsOpen(true)}
            />
          </>
        )}
      </main>

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSaved={setSettings}
      />

      <KnowledgeDialog
        open={knowledgeOpen}
        onOpenChange={setKnowledgeOpen}
      />

      <AnimationsDialog
        open={animationsOpen}
        onOpenChange={setAnimationsOpen}
      />
    </div>
  );
}
