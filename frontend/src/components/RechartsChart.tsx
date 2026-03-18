import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { ChartSpec } from "@/types";

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function getColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}

const tooltipStyle = {
  borderRadius: "8px",
  border: "1px solid var(--color-border)",
  backgroundColor: "var(--color-card)",
  color: "var(--color-card-foreground)",
  fontSize: "12px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

const axisTickStyle = { fontSize: 11, fill: "var(--color-muted-foreground)" };

interface RechartsChartProps {
  spec: ChartSpec;
}

function BarChartRenderer({ spec }: { spec: ChartSpec }) {
  const { data, xKey, series, config } = spec;
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        {config?.showGrid !== false && (
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
        )}
        <XAxis
          dataKey={xKey}
          tick={axisTickStyle}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          label={
            config?.xLabel
              ? { value: config.xLabel, position: "insideBottom", offset: -4, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <YAxis
          tick={axisTickStyle}
          axisLine={false}
          tickLine={false}
          label={
            config?.yLabel
              ? { value: config.yLabel, angle: -90, position: "insideLeft", offset: 10, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.4 }} />
        {(config?.showLegend !== false && series.length > 1) && (
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        )}
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={getColor(i)}
            stackId={config?.stacked ? "stack" : undefined}
            radius={[4, 4, 0, 0] as [number, number, number, number]}
            maxBarSize={60}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function LineChartRenderer({ spec }: { spec: ChartSpec }) {
  const { data, xKey, series, config } = spec;
  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        {config?.showGrid !== false && (
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
        )}
        <XAxis
          dataKey={xKey}
          tick={axisTickStyle}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          label={
            config?.xLabel
              ? { value: config.xLabel, position: "insideBottom", offset: -4, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <YAxis
          tick={axisTickStyle}
          axisLine={false}
          tickLine={false}
          label={
            config?.yLabel
              ? { value: config.yLabel, angle: -90, position: "insideLeft", offset: 10, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <Tooltip contentStyle={tooltipStyle} />
        {(config?.showLegend !== false && series.length > 1) && (
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        )}
        {series.map((s, i) => (
          <Line
            key={s.key}
            type={config?.curved !== false ? "monotone" : "linear"}
            dataKey={s.key}
            name={s.label}
            stroke={getColor(i)}
            strokeWidth={2}
            dot={{ r: 3, fill: getColor(i) }}
            activeDot={{ r: 5, strokeWidth: 0 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

function AreaChartRenderer({ spec }: { spec: ChartSpec }) {
  const { data, xKey, series, config } = spec;
  return (
    <ResponsiveContainer width="100%" height={350}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.key} id={`gradient-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={getColor(i)} stopOpacity={0.3} />
              <stop offset="95%" stopColor={getColor(i)} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        {config?.showGrid !== false && (
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
        )}
        <XAxis
          dataKey={xKey}
          tick={axisTickStyle}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          label={
            config?.xLabel
              ? { value: config.xLabel, position: "insideBottom", offset: -4, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <YAxis
          tick={axisTickStyle}
          axisLine={false}
          tickLine={false}
          label={
            config?.yLabel
              ? { value: config.yLabel, angle: -90, position: "insideLeft", offset: 10, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <Tooltip contentStyle={tooltipStyle} />
        {(config?.showLegend !== false && series.length > 1) && (
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        )}
        {series.map((s, i) => (
          <Area
            key={s.key}
            type={config?.curved !== false ? "monotone" : "linear"}
            dataKey={s.key}
            name={s.label}
            stroke={getColor(i)}
            strokeWidth={2}
            fill={`url(#gradient-${s.key})`}
            stackId={config?.stacked ? "stack" : undefined}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function PieChartRenderer({ spec }: { spec: ChartSpec }) {
  const { data, series, config } = spec;
  const nameKey = config?.nameKey ?? spec.xKey ?? "name";
  const valueKey = series[0]?.key ?? "value";

  return (
    <ResponsiveContainer width="100%" height={350}>
      <PieChart>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Pie
          data={data}
          dataKey={valueKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          outerRadius={120}
          innerRadius={60}
          paddingAngle={2}
          strokeWidth={2}
          stroke="var(--color-card)"
          label={({ name, percent }: { name?: string; percent?: number }) =>
            `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`
          }
          labelLine={{ stroke: "var(--color-muted-foreground)", strokeWidth: 1 }}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={getColor(i)} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

function ScatterChartRenderer({ spec }: { spec: ChartSpec }) {
  const { data, xKey, series, config } = spec;
  return (
    <ResponsiveContainer width="100%" height={350}>
      <ScatterChart margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        {config?.showGrid !== false && (
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
        )}
        <XAxis
          dataKey={xKey}
          type="number"
          tick={axisTickStyle}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          name={config?.xLabel ?? xKey}
          label={
            config?.xLabel
              ? { value: config.xLabel, position: "insideBottom", offset: -4, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <YAxis
          dataKey={series[0]?.key}
          type="number"
          tick={axisTickStyle}
          axisLine={false}
          tickLine={false}
          name={series[0]?.label}
          label={
            config?.yLabel
              ? { value: config.yLabel, angle: -90, position: "insideLeft", offset: 10, style: { fontSize: 12, fill: "var(--color-muted-foreground)" } }
              : undefined
          }
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
        <Scatter
          name={series[0]?.label ?? "Data"}
          data={data}
          fill={getColor(0)}
          opacity={0.7}
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

export function RechartsChart({ spec }: RechartsChartProps) {
  switch (spec.type) {
    case "bar":
      return <BarChartRenderer spec={spec} />;
    case "line":
      return <LineChartRenderer spec={spec} />;
    case "area":
      return <AreaChartRenderer spec={spec} />;
    case "pie":
      return <PieChartRenderer spec={spec} />;
    case "scatter":
      return <ScatterChartRenderer spec={spec} />;
    default:
      return null;
  }
}
