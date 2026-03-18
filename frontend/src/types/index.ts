export interface ToolCallDisplay {
  toolName: string;
  args: Record<string, unknown>;
  result?: string;
}

export interface ChartSeries {
  key: string;
  label: string;
}

export interface ChartConfig {
  stacked?: boolean;
  xLabel?: string;
  yLabel?: string;
  nameKey?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  curved?: boolean;
}

export interface ChartSpec {
  type: "bar" | "line" | "area" | "pie" | "scatter";
  data: Record<string, unknown>[];
  xKey: string;
  series: ChartSeries[];
  config?: ChartConfig;
}

export interface VisualizationData {
  title: string;
  plotlyJson: string;
}

export interface TableData {
  title: string;
  columns: string[];
  data: Record<string, unknown>[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking: string;
  toolCalls: ToolCallDisplay[];
  visualizations: VisualizationData[];
  tables: TableData[];
  isStreaming: boolean;
  error?: string;
  timestamp?: string;
  thinkingDuration?: number | null;
}

export interface DatasetInfo {
  name: string;
  rows: number;
  columns: number;
  column_names: string[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail extends ConversationSummary {
  display_messages: ChatMessage[];
}
