import { useState, useRef, useEffect, useCallback } from "react";
import {
  Plus,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/time";
import { DatasetPanel } from "./DatasetSidebar";
import type { ConversationSummary } from "@/types";

interface ConversationSidebarProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

interface TimeGroup {
  label: string;
  conversations: ConversationSummary[];
}

function groupConversations(convs: ConversationSummary[]): TimeGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
  const startOfWeek = new Date(startOfToday.getTime() - 7 * 86400000);

  const today: ConversationSummary[] = [];
  const yesterday: ConversationSummary[] = [];
  const lastWeek: ConversationSummary[] = [];
  const older: ConversationSummary[] = [];

  for (const conv of convs) {
    const date = new Date(conv.updated_at);
    if (date >= startOfToday) today.push(conv);
    else if (date >= startOfYesterday) yesterday.push(conv);
    else if (date >= startOfWeek) lastWeek.push(conv);
    else older.push(conv);
  }

  const groups: TimeGroup[] = [];
  if (today.length > 0) groups.push({ label: "Today", conversations: today });
  if (yesterday.length > 0) groups.push({ label: "Yesterday", conversations: yesterday });
  if (lastWeek.length > 0) groups.push({ label: "Previous 7 days", conversations: lastWeek });
  if (older.length > 0) groups.push({ label: "Older", conversations: older });
  return groups;
}

function ConversationItem({
  conv,
  isActive,
  onSelect,
  onRename,
  onDelete,
}: {
  conv: ConversationSummary;
  isActive: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(conv.title);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleRename = useCallback(() => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== conv.title) {
      onRename(trimmed);
    }
    setIsEditing(false);
  }, [editTitle, conv.title, onRename]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleRename();
      } else if (e.key === "Escape") {
        setEditTitle(conv.title);
        setIsEditing(false);
      }
    },
    [handleRename, conv.title],
  );

  if (isConfirmingDelete) {
    return (
      <div className="flex items-center gap-2 rounded-lg mx-2 px-3 py-2.5 bg-destructive/10 border border-destructive/20 animate-fade-in-up">
        <Trash2 className="h-3.5 w-3.5 text-destructive shrink-0" />
        <span className="text-xs text-destructive font-medium flex-1">Delete this conversation?</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1 rounded hover:bg-destructive/20 text-destructive cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsConfirmingDelete(false);
          }}
          className="p-1 rounded hover:bg-muted text-muted-foreground cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg mx-2 px-3 py-2.5 cursor-pointer transition-all duration-150",
        isActive
          ? "bg-primary/5 shadow-sm"
          : "hover:bg-muted/70",
      )}
    >
      <MessageSquare
        className={cn(
          "h-4 w-4 shrink-0",
          isActive ? "text-primary" : "text-muted-foreground",
        )}
      />
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <input
            ref={inputRef}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleRename}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="w-full text-sm bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-primary"
          />
        ) : (
          <>
            <p
              className={cn(
                "text-sm truncate",
                isActive ? "font-medium text-foreground" : "text-foreground/80",
              )}
            >
              {conv.title}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {formatRelativeTime(conv.updated_at)}
            </p>
          </>
        )}
      </div>
      {!isEditing && (
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditTitle(conv.title);
              setIsEditing(true);
            }}
            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsConfirmingDelete(true);
            }}
            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onRename,
  onDelete,
}: ConversationSidebarProps) {
  const groups = groupConversations(conversations);

  return (
    <div className="hidden md:flex w-72 shrink-0 flex-col border-r bg-muted/10">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Conversations</h2>
        <button
          onClick={onNew}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New chat
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto py-2">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground/70">No conversations yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Start a new chat to begin
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-5 py-1.5">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.conversations.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv}
                      isActive={conv.id === activeId}
                      onSelect={() => onSelect(conv.id)}
                      onRename={(title) => onRename(conv.id, title)}
                      onDelete={() => onDelete(conv.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Datasets panel at bottom */}
      <DatasetPanel />
    </div>
  );
}
