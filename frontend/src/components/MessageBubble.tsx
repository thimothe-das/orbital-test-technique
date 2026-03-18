import { User, Bot, AlertCircle, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ThinkingBlock } from "./ThinkingBlock";
import { ToolCallBlock } from "./ToolCallBlock";
import { PlotlyChart } from "./PlotlyChart";
import { DataTable } from "./DataTable";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { formatRelativeTime } from "@/lib/time";
import type { ChatMessage } from "@/types";
import type { DisplayVariant } from "./ThinkingBlock";

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
  displayVariant?: DisplayVariant;
  /** Timeline mode: called when user clicks the thinking label */
  onOpenActivity?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  onRetry,
  displayVariant = "timeline",
  onOpenActivity,
}: MessageBubbleProps) {
  const formattedTime = message.timestamp
    ? formatRelativeTime(message.timestamp)
    : undefined;

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-start gap-3 max-w-[80%]">
              <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-primary-foreground text-sm">
                {message.content}
              </div>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary">
                <User className="h-4 w-4 text-primary-foreground" />
              </div>
            </div>
          </TooltipTrigger>
          {formattedTime && (
            <TooltipContent side="left">{formattedTime}</TooltipContent>
          )}
        </Tooltip>
      </div>
    );
  }

  const hasThinking = !!message.thinking;
  const hasActivity = hasThinking || message.toolCalls.length > 0;

  return (
    <div className="flex justify-start">
      <div className="flex items-start gap-3 max-w-[85%] w-full">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
              <Bot className="h-4 w-4 text-secondary-foreground" />
            </div>
          </TooltipTrigger>
          {formattedTime && (
            <TooltipContent side="left">{formattedTime}</TooltipContent>
          )}
        </Tooltip>
        <div className="space-y-3 flex-1 min-w-0">
          {/* Timeline mode: clickable label for any activity (thinking or tool calls) */}
          {hasActivity && displayVariant === "timeline" && (
            <ThinkingBlock
              content={message.thinking}
              isStreaming={message.isStreaming}
              variant="timeline"
              thinkingDuration={message.thinkingDuration}
              onOpenActivity={() => onOpenActivity?.(message.id)}
            />
          )}

          {/* Classic mode: inline collapsible dropdowns */}
          {hasActivity && displayVariant === "classic" && (
            <div className="space-y-2">
              {hasThinking && (
                <ThinkingBlock
                  content={message.thinking}
                  isStreaming={message.isStreaming}
                  variant="classic"
                  thinkingDuration={message.thinkingDuration}
                />
              )}
              {message.toolCalls.map((tc, i) => (
                <ToolCallBlock key={i} toolCall={tc} variant="classic" />
              ))}
            </div>
          )}

          {message.visualizations.map((vis, i) => (
            <PlotlyChart key={i} data={vis} />
          ))}

          {message.tables.map((table, i) => (
            <DataTable key={i} data={table} />
          ))}

          {message.error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-sm font-medium text-destructive">
                    Something went wrong
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {message.error}
                  </p>
                  {onRetry && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onRetry}
                      className="mt-2 gap-2"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {message.content && (
            <div className="text-sm leading-relaxed prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
              {message.isStreaming && (
                <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-foreground" />
              )}
            </div>
          )}

          {message.isStreaming &&
            !message.content &&
            !message.thinking &&
            !message.error &&
            message.toolCalls.length === 0 && (
              <div className="flex items-center gap-1.5 py-1">
                <span className="typing-dot inline-block h-2 w-2 rounded-full bg-muted-foreground/40" />
                <span className="typing-dot inline-block h-2 w-2 rounded-full bg-muted-foreground/40" />
                <span className="typing-dot inline-block h-2 w-2 rounded-full bg-muted-foreground/40" />
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
