import { useEffect, useState } from "react";
import { Database, ChevronRight, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { fetchDatasets } from "@/lib/api";
import type { DatasetInfo } from "@/types";

export function DatasetPanel() {
  const [datasets, setDatasets] = useState<DatasetInfo[]>([]);
  const [expandedDataset, setExpandedDataset] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchDatasets()
      .then(setDatasets)
      .catch((err) => console.error("Failed to load datasets:", err));
  }, []);

  if (datasets.length === 0) return null;

  return (
    <div className="border-t">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold hover:bg-muted/50 transition-colors cursor-pointer"
      >
        <Database className="h-4 w-4 text-muted-foreground" />
        <span>Datasets</span>
        <Badge variant="secondary" className="ml-auto text-[10px]">
          {datasets.length}
        </Badge>
        {isOpen ? (
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
        )}
      </button>
      {isOpen && (
        <div className="px-2 pb-2 space-y-0.5">
          {datasets.map((ds) => (
            <div key={ds.name}>
              <button
                onClick={() =>
                  setExpandedDataset(expandedDataset === ds.name ? null : ds.name)
                }
                className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs hover:bg-muted transition-colors cursor-pointer"
              >
                <ChevronRight
                  className={cn(
                    "h-3 w-3 text-muted-foreground transition-transform shrink-0",
                    expandedDataset === ds.name && "rotate-90",
                  )}
                />
                <span className="font-medium truncate">{ds.name}</span>
                <Badge variant="secondary" className="ml-auto text-[10px]">
                  {ds.rows.toLocaleString()}
                </Badge>
              </button>
              {expandedDataset === ds.name && (
                <div className="ml-8 pb-1 space-y-0.5">
                  {ds.column_names.map((col) => (
                    <div
                      key={col}
                      className="text-[11px] text-muted-foreground px-2 py-0.5 truncate"
                    >
                      {col}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
