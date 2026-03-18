import { useEffect, useRef } from "react";
import { MessageBubble } from "./MessageBubble";
import { SuggestionPrompts } from "./SuggestionPrompts";
import type { ChatMessage } from "@/types";
import type { DisplayVariant } from "./ThinkingBlock";

interface MessageListProps {
  messages: ChatMessage[];
  onRetry?: () => void;
  onSend?: (message: string) => void;
  displayVariant?: DisplayVariant;
  onOpenActivity?: (messageId: string) => void;
}

export function MessageList({
  messages,
  onRetry,
  onSend,
  displayVariant = "timeline",
  onOpenActivity,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground p-4">
        <div className="flex flex-col items-center space-y-6">
          <div className="text-center space-y-2">
            <p className="text-lg font-medium text-foreground">Data Analysis Agent</p>
            <p className="text-sm">Ask a question or try one of these examples</p>
          </div>
          {onSend && <SuggestionPrompts onSend={onSend} />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      {messages.map((msg, i) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          onRetry={msg.error && i === messages.length - 1 ? onRetry : undefined}
          displayVariant={displayVariant}
          onOpenActivity={onOpenActivity}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
