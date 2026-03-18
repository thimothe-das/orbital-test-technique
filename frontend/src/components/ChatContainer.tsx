import { useCallback, useState, useEffect, useRef } from "react";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { ConversationSidebar } from "./ConversationSidebar";
import { ActivityPanel } from "./ActivityPanel";
import { List, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DisplayVariant } from "./ThinkingBlock";

export function ChatContainer() {
  const {
    conversations,
    activeId,
    select,
    remove,
    rename,
    updateConversationInList,
    refreshList,
  } = useConversations();

  const [displayVariant, setDisplayVariant] = useState<DisplayVariant>("timeline");
  const [activityMessageId, setActivityMessageId] = useState<string | null>(null);
  const [panelElapsed, setPanelElapsed] = useState(0);

  // Track per-message streaming start times for live counter
  const startTimes = useRef<Map<string, number>>(new Map());

  const handleTitleUpdate = useCallback(
    (title: string) => {
      if (activeId) {
        updateConversationInList(activeId, { title });
      }
    },
    [activeId, updateConversationInList],
  );

  const handleConversationCreated = useCallback(
    (id: string) => {
      select(id);
      refreshList();
    },
    [select, refreshList],
  );

  const { messages, isLoading, sendMessage, retry } = useChat(
    activeId,
    handleTitleUpdate,
    handleConversationCreated,
  );

  // Record start times when messages first get thinking content
  useEffect(() => {
    for (const msg of messages) {
      if (msg.thinking && msg.isStreaming && !startTimes.current.has(msg.id)) {
        startTimes.current.set(msg.id, Date.now());
      }
    }
  }, [messages]);

  const activityMessage = activityMessageId
    ? messages.find((m) => m.id === activityMessageId) ?? null
    : null;

  // Live elapsed counter for the active panel message
  useEffect(() => {
    if (!activityMessage) return;

    // If the message has a final duration (from useChat), use it
    if (activityMessage.thinkingDuration != null) {
      setPanelElapsed(activityMessage.thinkingDuration);
      return;
    }

    // If still streaming, tick every second
    if (activityMessage.isStreaming) {
      const start = startTimes.current.get(activityMessage.id) ?? Date.now();
      setPanelElapsed(Math.round((Date.now() - start) / 1000));

      const interval = setInterval(() => {
        setPanelElapsed(Math.round((Date.now() - start) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }

    // Not streaming, no stored duration (historical message) — show 0
    setPanelElapsed(0);
  }, [activityMessage?.id, activityMessage?.isStreaming, activityMessage?.thinkingDuration]);

  const handleOpenActivity = useCallback((messageId: string) => {
    setActivityMessageId((prev) => (prev === messageId ? null : messageId));
  }, []);

  const handleCloseActivity = useCallback(() => {
    setActivityMessageId(null);
  }, []);

  // Close panel when switching conversations
  useEffect(() => {
    setActivityMessageId(null);
    startTimes.current.clear();
  }, [activeId]);

  // Close panel when switching to classic mode
  useEffect(() => {
    if (displayVariant === "classic") setActivityMessageId(null);
  }, [displayVariant]);

  const handleSend = useCallback(
    (message: string) => {
      sendMessage(message);
    },
    [sendMessage],
  );

  const handleNewChat = useCallback(() => {
    select(null);
  }, [select]);

  return (
    <div className="flex h-screen">
      <ConversationSidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={select}
        onNew={handleNewChat}
        onRename={rename}
        onDelete={remove}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <header className="border-b px-4 py-3 flex items-center gap-3">
          <h1 className="text-base font-semibold">Data Analysis Agent</h1>
          <div className="ml-auto flex items-center rounded-lg border bg-muted/50 p-0.5">
            <button
              onClick={() => setDisplayVariant("classic")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                displayVariant === "classic"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="h-3.5 w-3.5" />
              Classic
            </button>
            <button
              onClick={() => setDisplayVariant("timeline")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                displayVariant === "timeline"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Workflow className="h-3.5 w-3.5" />
              Timeline
            </button>
          </div>
        </header>

        <div className="flex flex-1 min-h-0">
          <div className="flex flex-1 flex-col min-w-0">
            <MessageList
              messages={messages}
              onRetry={retry}
              onSend={handleSend}
              displayVariant={displayVariant}
              onOpenActivity={displayVariant === "timeline" ? handleOpenActivity : undefined}
            />
            <ChatInput onSend={handleSend} disabled={isLoading} />
          </div>

          {activityMessage && displayVariant === "timeline" && (
            <ActivityPanel
              message={activityMessage}
              elapsed={panelElapsed}
              onClose={handleCloseActivity}
            />
          )}
        </div>
      </div>
    </div>
  );
}
