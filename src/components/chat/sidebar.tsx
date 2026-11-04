"use client";

import {
  Database,
  Film,
  MessageSquarePlus,
  MessagesSquare,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ConversationSummary } from "@/types/api";

type Props = {
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onOpenSettings: () => void;
  onOpenKnowledge: () => void;
  onOpenAnimations: () => void;
};

export function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onOpenSettings,
  onOpenKnowledge,
  onOpenAnimations,
}: Props) {
  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex size-7 items-center justify-center rounded-lg border border-border/80 bg-foreground text-xs font-bold text-background shadow-sm">
          A
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold tracking-tight">
            Universal Assistant
          </span>
          <span className="text-[10px] text-muted-foreground font-mono">
            AI & Animation Studio
          </span>
        </div>
      </div>

      <div className="px-3 pb-2">
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start gap-2 active:scale-[0.98]"
          onClick={onNew}
        >
          <MessageSquarePlus className="h-4 w-4" />
          New chat
        </Button>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 pb-2">
          {conversations.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No conversations yet.
            </p>
          )}
          {conversations.map(c => (
            <div
              key={c.id}
              className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                c.id === activeId
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent/60"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                title={c.title}
              >
                <MessagesSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{c.title}</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100"
                  >
                    <span className="sr-only">Conversation options</span>
                    <span className="text-xs leading-none">···</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => onDelete(c.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      </ScrollArea>

      <div className="space-y-0.5 border-t border-border p-3">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start gap-2 active:scale-[0.98]"
          onClick={onOpenKnowledge}
        >
          <Database className="h-4 w-4" />
          Knowledge Base
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start gap-2 active:scale-[0.98]"
          onClick={onOpenAnimations}
        >
          <Film className="h-4 w-4 text-sky-500" />
          <span>Code & Animations</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start gap-2 active:scale-[0.98]"
          onClick={onOpenSettings}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Button>
      </div>
    </aside>
  );
}
