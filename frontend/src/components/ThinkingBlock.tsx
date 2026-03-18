import { useState, useEffect, useRef } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronRight, Brain, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type DisplayVariant = "classic" | "timeline";

interface ThinkingBlockProps {
  content: string;
  isStreaming: boolean;
  variant?: DisplayVariant;
  /** Final thinking duration in seconds (from useChat). Null = not finished or unknown. */
  thinkingDuration?: number | null;
  /** Timeline mode: called when user clicks the label to open side panel */
  onOpenActivity?: () => void;
}

export function ThinkingBlock({
  content,
  isStreaming,
  variant = "timeline",
  thinkingDuration = null,
  onOpenActivity,
}: ThinkingBlockProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  // Live counter while streaming
  useEffect(() => {
    if (!isStreaming) return;
    const start = startTimeRef.current;
    const interval = setInterval(() => {
      setElapsed(Math.round((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isStreaming]);

  useEffect(() => {
    if (!isStreaming && variant === "classic") setIsOpen(false);
  }, [isStreaming, variant]);

  // Use the authoritative duration from useChat when available, otherwise live counter
  const duration = isStreaming ? elapsed : (thinkingDuration ?? elapsed);

  const formatDuration = (secs: number) => {
    if (secs < 1) return "< 1s";
    return `${secs}s`;
  };

  const classicLabel = isStreaming
    ? `Thinking... ${formatDuration(elapsed)}`
    : thinkingDuration != null
      ? `Thought for ${formatDuration(thinkingDuration)}`
      : "Thinking";

  // ── Timeline variant: just a clickable label ──
  if (variant === "timeline") {
    return (
      <button
        onClick={onOpenActivity}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group"
      >
        {isStreaming ? (
          <Sparkles className="h-4 w-4 text-violet-500 step-dot-active" />
        ) : (
          <Brain className="h-4 w-4 text-violet-400" />
        )}
        <span className="font-medium">
          {isStreaming
            ? `Thinking for ${formatDuration(duration)}`
            : thinkingDuration != null
              ? `Thought for ${formatDuration(duration)}`
              : "Thinking"}
        </span>
        {isStreaming && (
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-violet-500 step-dot-active" />
        )}
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
      </button>
    );
  }

  // ── Classic variant: inline collapsible dropdown ──
  return (
    <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
      <div className="rounded-lg border bg-muted/30">
        <Collapsible.Trigger className="flex w-full items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
          <ChevronRight
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isOpen && "rotate-90",
            )}
          />
          <Brain className="h-4 w-4" />
          <span className="font-medium">{classicLabel}</span>
          {isStreaming && (
            <span className="ml-1 inline-block h-2 w-2 animate-pulse rounded-full bg-blue-500" />
          )}
        </Collapsible.Trigger>
        <Collapsible.Content forceMount className="collapsible-content">
          <div className="overflow-hidden min-h-0">
            <div className="px-3 pb-3">
              <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {content}
              </div>
            </div>
          </div>
        </Collapsible.Content>
      </div>
    </Collapsible.Root>
  );
}
