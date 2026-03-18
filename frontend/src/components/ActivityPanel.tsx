import { X, Brain, Database, BarChart3, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types";

interface ActivityPanelProps {
  message: ChatMessage;
  elapsed: number;
  onClose: () => void;
}

const toolIcons: Record<string, typeof Database> = {
  query_data: Database,
  visualize: BarChart3,
};

const toolColors: Record<string, string> = {
  query_data: "text-blue-500",
  visualize: "text-purple-500",
};

export function ActivityPanel({ message, elapsed, onClose }: ActivityPanelProps) {
  const duration = elapsed;

  return (
    <div className="w-[400px] shrink-0 border-l bg-background flex flex-col h-full animate-slide-in-right">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Activity</h2>
          <span className="text-xs text-muted-foreground">· {duration}s</span>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1 hover:bg-muted transition-colors cursor-pointer"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="relative pl-6">
          {/* Vertical timeline line */}
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border" />

          <div className="space-y-4">
            {/* Thinking step */}
            {message.thinking && (
              <div className="relative">
                <div
                  className={cn(
                    "absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-background flex items-center justify-center",
                    message.isStreaming && message.toolCalls.length === 0
                      ? "bg-violet-400"
                      : "bg-violet-300",
                  )}
                >
                  {message.isStreaming && message.toolCalls.length === 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white step-dot-active" />
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-violet-400" />
                    <span className="text-sm font-medium text-foreground">Thinking</span>
                  </div>
                  <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                    {message.thinking}
                    {message.isStreaming && message.toolCalls.length === 0 && (
                      <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-violet-400 align-text-bottom" />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tool call steps */}
            {message.toolCalls.map((tc, i) => {
              const ToolIcon = toolIcons[tc.toolName] ?? Database;
              const color = toolColors[tc.toolName] ?? "text-gray-500";
              const isComplete = !!tc.result;
              const isLast = i === message.toolCalls.length - 1;
              const isActive = !isComplete && message.isStreaming;

              return (
                <div key={i} className="relative">
                  <div
                    className={cn(
                      "absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-background flex items-center justify-center",
                      isComplete
                        ? "bg-emerald-400"
                        : "bg-blue-400",
                    )}
                  >
                    {isActive && isLast && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white step-dot-active" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ToolIcon className={cn("h-4 w-4", color)} />
                      <span className="text-sm font-medium text-foreground">
                        {tc.toolName}
                      </span>
                      {isComplete ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                      )}
                    </div>

                    {/* Args */}
                    {Object.entries(tc.args).map(([key, value]) => {
                      const strVal =
                        typeof value === "string"
                          ? value
                          : JSON.stringify(value, null, 2);
                      return (
                        <div key={key}>
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            {key}
                          </span>
                          <pre className="mt-1 rounded-md bg-muted p-2 text-xs overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
                            {strVal}
                          </pre>
                        </div>
                      );
                    })}

                    {/* Result */}
                    {tc.result && (
                      <div>
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Result
                        </span>
                        <pre className="mt-1 rounded-md bg-emerald-50 border border-emerald-100 p-2 text-xs overflow-x-auto whitespace-pre-wrap font-mono text-emerald-900 leading-relaxed max-h-48 overflow-y-auto">
                          {tc.result.length > 500
                            ? tc.result.slice(0, 500) + "..."
                            : tc.result}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
