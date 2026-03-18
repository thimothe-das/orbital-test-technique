import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { RechartsChart } from "./RechartsChart";
import { plotlyToChartSpec } from "@/lib/chartConverter";
import { cn } from "@/lib/utils";
import type { VisualizationData } from "@/types";

interface PlotlyChartProps {
  data: VisualizationData;
}

export function PlotlyChart({ data }: PlotlyChartProps) {
  const parsed = useMemo(() => {
    try {
      return JSON.parse(data.plotlyJson);
    } catch {
      return null;
    }
  }, [data.plotlyJson]);

  const chartSpec = useMemo(
    () => plotlyToChartSpec(data.plotlyJson),
    [data.plotlyJson]
  );

  const canEnhance = chartSpec !== null;
  const [mode, setMode] = useState<"enhanced" | "plotly">(
    canEnhance ? "enhanced" : "plotly"
  );

  if (!parsed) {
    return (
      <Card>
        <CardContent className="p-4 text-sm text-destructive">
          Failed to parse chart data
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">{data.title}</CardTitle>
          {canEnhance && (
            <div className="flex rounded-lg border border-border bg-muted p-0.5 shrink-0">
              <button
                onClick={() => setMode("enhanced")}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-md transition-all",
                  mode === "enhanced"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Enhanced
              </button>
              <button
                onClick={() => setMode("plotly")}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-md transition-all",
                  mode === "plotly"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Plotly
              </button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {mode === "enhanced" && chartSpec ? (
          <RechartsChart spec={chartSpec} />
        ) : (
          <Plot
            data={parsed.data}
            layout={{
              ...parsed.layout,
              autosize: true,
              margin: { l: 50, r: 30, t: 40, b: 50 },
            }}
            config={{ responsive: true, displayModeBar: true }}
            style={{ width: "100%", height: "400px" }}
            useResizeHandler
          />
        )}
      </CardContent>
    </Card>
  );
}
