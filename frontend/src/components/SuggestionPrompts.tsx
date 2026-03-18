import {
  BarChart3,
  Table2,
  PieChart,
  TrendingUp,
  GitCompareArrows,
  Calculator,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";

interface Suggestion {
  icon: LucideIcon;
  label: string;
  prompt: string;
}

const SUGGESTIONS: Suggestion[] = [
  {
    icon: BarChart3,
    label: "Visualize trends",
    prompt: "Show me monthly revenue trends across all regions as a line chart",
  },
  {
    icon: Table2,
    label: "Explore data",
    prompt: "Who are the top 10 credit card customers by total purchases?",
  },
  {
    icon: PieChart,
    label: "Compare categories",
    prompt: "What is the distribution of fuel types in the car price dataset?",
  },
  {
    icon: TrendingUp,
    label: "Analyze churn",
    prompt: "What is the churn rate by contract type? Show it as a bar chart",
  },
  {
    icon: GitCompareArrows,
    label: "Compare products",
    prompt: "Compare total revenue by product across all regions",
  },
  {
    icon: Calculator,
    label: "Get statistics",
    prompt:
      "What is the average car price by make for the top 5 most common makes?",
  },
];

interface SuggestionPromptsProps {
  onSend: (message: string) => void;
}

export function SuggestionPrompts({ onSend }: SuggestionPromptsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl w-full">
      {SUGGESTIONS.map((suggestion, index) => {
        const Icon = suggestion.icon;
        return (
          <button
            key={index}
            onClick={() => onSend(suggestion.prompt)}
            className="animate-fade-in-up group rounded-xl border bg-card p-4 text-left transition-all hover:border-primary/30 hover:shadow-md cursor-pointer"
            style={{ animationDelay: `${index * 75}ms` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary">
                <Icon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
              </div>
              <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {suggestion.label}
            </p>
            <p className="mt-1 text-sm text-foreground line-clamp-2">
              {suggestion.prompt}
            </p>
          </button>
        );
      })}
    </div>
  );
}
