import type { ChartSpec, ChartSeries, ChartConfig } from "@/types";

/**
 * Plotly binary data object — numeric arrays are often encoded as base64.
 * Format: { dtype: "f8", bdata: "base64string..." }
 */
interface PlotlyBinaryArray {
  dtype: string;
  bdata: string;
}

interface PlotlyTrace {
  type?: string;
  x?: unknown[] | PlotlyBinaryArray;
  y?: unknown[] | PlotlyBinaryArray;
  name?: string;
  mode?: string;
  fill?: string;
  labels?: unknown[] | PlotlyBinaryArray;
  values?: unknown[] | PlotlyBinaryArray;
  marker?: { color?: string | string[] | PlotlyBinaryArray };
  orientation?: string;
}

interface PlotlyAxisTitle {
  text?: string;
}

interface PlotlyAxis {
  title?: string | PlotlyAxisTitle;
}

interface PlotlyLayout {
  xaxis?: PlotlyAxis;
  yaxis?: PlotlyAxis;
  barmode?: string;
}

interface PlotlyFigure {
  data: PlotlyTrace[];
  layout?: PlotlyLayout;
}

// --- Base64 binary decoding for Plotly's compressed numeric arrays ---

function isBinaryArray(val: unknown): val is PlotlyBinaryArray {
  return (
    val !== null &&
    typeof val === "object" &&
    "dtype" in (val as Record<string, unknown>) &&
    "bdata" in (val as Record<string, unknown>)
  );
}

function decodeBinaryArray(bin: PlotlyBinaryArray): number[] {
  const raw = atob(bin.bdata);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  const buffer = bytes.buffer;

  switch (bin.dtype) {
    case "f8": {
      const arr = new Float64Array(buffer);
      return Array.from(arr);
    }
    case "f4": {
      const arr = new Float32Array(buffer);
      return Array.from(arr);
    }
    case "i4":
    case "i32": {
      const arr = new Int32Array(buffer);
      return Array.from(arr);
    }
    case "i8":
    case "i64": {
      // Int64 not natively supported in JS typed arrays — read as two 32-bit ints
      const view = new DataView(buffer);
      const result: number[] = [];
      for (let i = 0; i < buffer.byteLength; i += 8) {
        result.push(Number(view.getBigInt64(i, true)));
      }
      return result;
    }
    case "i2":
    case "i16": {
      const arr = new Int16Array(buffer);
      return Array.from(arr);
    }
    case "u1":
    case "u8": {
      return Array.from(bytes);
    }
    case "u2":
    case "u16": {
      const arr = new Uint16Array(buffer);
      return Array.from(arr);
    }
    case "u4":
    case "u32": {
      const arr = new Uint32Array(buffer);
      return Array.from(arr);
    }
    default: {
      // Fallback: try float64
      const arr = new Float64Array(buffer);
      return Array.from(arr);
    }
  }
}

/**
 * Resolve a Plotly data field — could be a plain array or a binary-encoded array.
 */
function resolveArray(val: unknown[] | PlotlyBinaryArray | undefined): unknown[] {
  if (!val) return [];
  if (isBinaryArray(val)) return decodeBinaryArray(val);
  return val;
}

// --- Date formatting ---

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T/;

function formatDateLabel(val: unknown): string {
  const s = String(val);
  if (ISO_DATE_RE.test(s)) {
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
  }
  return s;
}

// --- Axis label extraction ---

function getAxisLabel(axis?: PlotlyAxis): string | undefined {
  if (!axis?.title) return undefined;
  if (typeof axis.title === "string") return axis.title;
  return axis.title.text;
}

// --- Chart type detection ---

function detectChartType(
  traces: PlotlyTrace[]
): ChartSpec["type"] | null {
  if (traces.length === 0) return null;

  const first = traces[0];
  const plotlyType = first.type ?? "scatter";

  if (plotlyType === "bar") return "bar";
  if (plotlyType === "pie") return "pie";

  if (plotlyType === "scatter" || plotlyType === "scattergl") {
    if (first.fill && first.fill !== "none") return "area";
    const mode = first.mode ?? "lines";
    if (mode.includes("lines")) return "line";
    return "scatter";
  }

  if (plotlyType === "histogram") return "bar";

  return null;
}

// --- Cartesian chart conversion (bar, line, area, scatter) ---

function convertCartesian(
  traces: PlotlyTrace[],
  chartType: "bar" | "line" | "area" | "scatter",
  layout?: PlotlyLayout
): ChartSpec | null {
  // Resolve all arrays (decode binary if needed)
  const resolved = traces.map((t) => ({
    x: resolveArray(t.x),
    y: resolveArray(t.y),
    name: t.name,
  }));

  // Collect all unique x values across traces, preserving order
  const xSet = new Map<string, string>();
  for (const trace of resolved) {
    for (const val of trace.x) {
      const raw = String(val);
      if (!xSet.has(raw)) {
        xSet.set(raw, formatDateLabel(val));
      }
    }
  }

  const xEntries = Array.from(xSet.entries()); // [rawKey, formattedLabel]
  if (xEntries.length === 0) return null;

  // Build series metadata
  const series: ChartSeries[] = resolved.map((t, i) => ({
    key: t.name || `Series ${i + 1}`,
    label: t.name || `Series ${i + 1}`,
  }));

  // Pivot: one row per x value, one column per series
  const data: Record<string, unknown>[] = xEntries.map(([rawKey, label]) => {
    const row: Record<string, unknown> = { x: label };
    for (const trace of resolved) {
      const seriesKey = trace.name || `Series ${resolved.indexOf(trace) + 1}`;
      const idx = trace.x.findIndex((v) => String(v) === rawKey);
      const yVal = idx >= 0 ? trace.y[idx] : null;
      row[seriesKey] = typeof yVal === "number" ? Math.round(yVal * 100) / 100 : yVal;
    }
    return row;
  });

  const config: ChartConfig = {
    xLabel: getAxisLabel(layout?.xaxis),
    yLabel: getAxisLabel(layout?.yaxis),
    showLegend: series.length > 1,
    showGrid: true,
  };

  if (chartType === "bar" && layout?.barmode === "stack") {
    config.stacked = true;
  }
  if (chartType === "line" || chartType === "area") {
    config.curved = true;
  }

  return { type: chartType, data, xKey: "x", series, config };
}

// --- Pie chart conversion ---

function convertPie(traces: PlotlyTrace[]): ChartSpec | null {
  const trace = traces[0];
  const labels = resolveArray(trace.labels);
  const values = resolveArray(trace.values);

  if (labels.length === 0 || values.length === 0) return null;

  const data = labels.map((label, i) => ({
    name: String(label),
    value: Math.round(Number(values[i]) * 100) / 100 || 0,
  }));

  return {
    type: "pie",
    data,
    xKey: "name",
    series: [{ key: "value", label: "Value" }],
    config: { nameKey: "name", showLegend: true },
  };
}

/**
 * Convert a Plotly JSON figure to a ChartSpec for Recharts rendering.
 * Returns null if the chart type is unsupported or conversion fails.
 */
export function plotlyToChartSpec(plotlyJson: string): ChartSpec | null {
  try {
    const fig: PlotlyFigure = JSON.parse(plotlyJson);
    if (!fig.data || !Array.isArray(fig.data) || fig.data.length === 0) {
      return null;
    }

    const chartType = detectChartType(fig.data);
    if (!chartType) return null;

    if (chartType === "pie") {
      return convertPie(fig.data);
    }

    return convertCartesian(fig.data, chartType, fig.layout);
  } catch {
    return null;
  }
}
