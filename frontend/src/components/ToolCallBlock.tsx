import { useState } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronRight, Database, BarChart3, CheckCircle2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ToolCallDisplay } from "@/types";
import type { DisplayVariant } from "./ThinkingBlock";

interface ToolCallBlockProps {
  toolCall: ToolCallDisplay;
  variant?: DisplayVariant;
}

const toolConfig: Record<
  string,
  { icon: typeof Database; color: string; activeColor: string }
> = {
  query_data: {
    icon: Database,
    color: "bg-blue-100 text-blue-700 border-blue-200",
    activeColor: "border-l-blue-400",
  },
  visualize: {
    icon: BarChart3,
    color: "bg-purple-100 text-purple-700 border-purple-200",
    activeColor: "border-l-purple-400",
  },
};

export function ToolCallBlock({
  toolCall,
  variant = "timeline",
}: ToolCallBlockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const config = toolConfig[toolCall.toolName] ?? {
    icon: Database,
    color: "bg-gray-100 text-gray-700 border-gray-200",
    activeColor: "border-l-gray-400",
  };
  const Icon = config.icon;
  const isComplete = !!toolCall.result;

  const renderArgs = () => {
    return Object.entries(toolCall.args).map(([key, value]) => {
      const strVal =
        typeof value === "string" ? value : JSON.stringify(value, null, 2);
      const isMultiline = strVal.includes("\n") || strVal.length > 80;
      return (
        <div key={key} className="mb-2 last:mb-0">
          <span className={cn(
            "text-xs font-semibold text-muted-foreground",
            variant === "timeline" && "uppercase tracking-wide",
          )}>
            {key}
          </span>
          {isMultiline ? (
            <pre className="mt-1 rounded-md bg-muted p-2.5 text-xs overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
              {strVal}
            </pre>
          ) : (
            <span className={cn(
              "ml-2 text-xs text-foreground",
              variant === "timeline" && "font-mono",
            )}>
              {strVal}
            </span>
          )}
        </div>
      );
    });
  };

  if (variant === "classic") {
    return (
      <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
        <div className="rounded-lg border">
          <Collapsible.Trigger className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted/50 transition-colors cursor-pointer">
            <ChevronRight
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                isOpen && "rotate-90",
              )}
            />
            <Icon className="h-4 w-4 text-muted-foreground" />
            <Badge variant="secondary" className={cn("text-xs", config.color)}>
              {toolCall.toolName}
            </Badge>
            {isComplete ? (
              <span className="text-xs text-green-600">completed</span>
            ) : (
              <span className="inline-block h-2 w-2 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
            )}
          </Collapsible.Trigger>
          <Collapsible.Content forceMount className="collapsible-content">
            <div className="overflow-hidden min-h-0">
              <div className="border-t px-3 py-3 space-y-3">
                <div>{renderArgs()}</div>
                {toolCall.result && (
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground">Result</span>
                    <pre className="mt-1 rounded bg-green-50 p-2 text-xs overflow-x-auto whitespace-pre-wrap font-mono text-green-900">
                      {toolCall.result.length > 500
                        ? toolCall.result.slice(0, 500) + "..."
                        : toolCall.result}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </Collapsible.Content>
        </div>
      </Collapsible.Root>
    );
  }

  return (
    <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
      <div
        className={cn(
          "rounded-lg border-l-[3px] transition-colors duration-300",
          isComplete
            ? "border-l-emerald-400/60 bg-muted/20"
            : config.activeColor + " bg-muted/30",
        )}
      >
        <Collapsible.Trigger className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-muted/30 transition-colors cursor-pointer">
          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200",
              isOpen && "rotate-90",
            )}
          />
          <Icon
            className={cn(
              "h-4 w-4",
              isComplete ? "text-emerald-500" : "text-muted-foreground",
            )}
          />
          <Badge
            variant="secondary"
            className={cn("text-xs border", config.color)}
          >
            {toolCall.toolName}
          </Badge>

          <span className="flex items-center gap-1.5 ml-auto">
            {isComplete ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-xs text-emerald-600 font-medium">
                  Done
                </span>
              </>
            ) : (
              <>
                <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                <span className="text-xs text-muted-foreground">
                  Running...
                </span>
              </>
            )}
          </span>
        </Collapsible.Trigger>

        <Collapsible.Content forceMount className="collapsible-content">
          <div className="overflow-hidden min-h-0">
            <div className="border-t border-border/50 px-3 py-3 space-y-3">
              <div>{renderArgs()}</div>
              {toolCall.result && (
                <div>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Result
                  </span>
                  <pre className="mt-1 rounded-md bg-emerald-50 border border-emerald-100 p-2.5 text-xs overflow-x-auto whitespace-pre-wrap font-mono text-emerald-900 leading-relaxed max-h-48 overflow-y-auto">
                    {toolCall.result.length > 500
                      ? toolCall.result.slice(0, 500) + "..."
                      : toolCall.result}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </Collapsible.Content>
      </div>
    </Collapsible.Root>
  );
}
