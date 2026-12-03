// Typed client for the InsightFlow REST API (served from the same origin under /api/v1).

export interface Dataset {
  id: string;
  filename: string;
  original_filename: string;
  file_size: number;
  row_count: number;
  column_count: number;
  upload_timestamp: string;
  processing_status: string;
  is_cleaned: boolean;
  cleaned_row_count: number | null;
}

export interface ColumnInfo {
  name: string;
  dtype: string;
  kind: "numeric" | "categorical" | "datetime" | "boolean" | "other";
  missing_count: number;
  missing_percentage: number;
  unique_count: number;
  sample_values: unknown[];
  is_numeric: boolean;
  is_datetime: boolean;
}

export interface DatasetDetail extends Dataset {
  columns: ColumnInfo[];
  checksum: string | null;
  /** Header of the original upload — cleaning options refer to these names. */
  original_columns: string[];
}

export interface Quality {
  total_rows: number;
  total_columns: number;
  missing_cells: number;
  missing_percentage: number;
  duplicate_rows: number;
  columns_with_missing_values: string[];
  columns_with_duplicate_names: number;
}

export interface UploadResult {
  dataset: Dataset;
  quality: Quality;
  columns: ColumnInfo[];
}

export interface Preview {
  dataset_id: string;
  columns: string[];
  rows: Record<string, unknown>[];
  total_rows: number;
  limit: number;
  offset: number;
  source: "original" | "cleaned";
}

export interface Bin {
  start: number;
  end: number;
  count: number;
}

export interface NumericStats {
  name: string;
  count: number;
  missing_count: number;
  missing_percentage: number;
  mean: number | null;
  median: number | null;
  std: number | null;
  minimum: number | null;
  maximum: number | null;
  q1: number | null;
  q3: number | null;
  iqr: number | null;
  skewness: number | null;
  outlier_count: number;
  histogram: Bin[];
}

export interface Frequency {
  value: unknown;
  count: number;
  percentage: number;
}

export interface CategoricalStats {
  name: string;
  count: number;
  missing_count: number;
  missing_percentage: number;
  unique_count: number;
  top_values: Frequency[];
}

export interface DatetimeStats {
  name: string;
  count: number;
  missing_count: number;
  missing_percentage: number;
  minimum: string | null;
  maximum: string | null;
  span_days: number | null;
}

export interface Profile {
  dataset_id: string;
  generated_at: string;
  source: string;
  overview: {
    row_count: number;
    column_count: number;
    numeric_column_count: number;
    categorical_column_count: number;
    datetime_column_count: number;
    missing_cells: number;
    missing_percentage: number;
    duplicate_rows: number;
    memory_usage_bytes: number;
  };
  quality: Quality;
  numeric_columns: NumericStats[];
  categorical_columns: CategoricalStats[];
  datetime_columns: DatetimeStats[];
  correlations: { columns: string[]; matrix: (number | null)[][] } | null;
  top_correlations: { column_a: string; column_b: string; correlation: number; strength: string }[];
  time_series: {
    date_column: string;
    metric_column: string;
    aggregation: string;
    granularity: string;
    points: { period: string; value: number; record_count: number }[];
  } | null;
  quality_issues: string[];
  important_columns: string[];
  summary: string;
}

export type MissingStrategy =
  | "none"
  | "drop_rows"
  | "fill_mean"
  | "fill_median"
  | "fill_mode"
  | "fill_constant"
  | "fill_zero";
export type Conversion = "numeric" | "datetime" | "string" | "category" | "boolean";

export interface CleaningRequest {
  drop_duplicates: boolean;
  missing_strategy: MissingStrategy;
  fill_value?: string | number | null;
  column_strategies?: Record<string, MissingStrategy>;
  type_conversions?: Record<string, Conversion>;
  normalize_columns: boolean;
  column_case: "preserve" | "lower" | "snake";
  drop_columns: string[];
  outlier_action: "none" | "clip" | "remove";
  outlier_columns: string[];
  outlier_iqr_multiplier: number;
}

export interface CleaningOperation {
  id: number;
  operation_type: string;
  operation_details: Record<string, unknown>;
  records_affected: number;
  created_at: string;
}

export interface CleaningResult {
  dataset_id: string;
  original_row_count: number;
  final_row_count: number;
  original_column_count: number;
  final_column_count: number;
  missing_values_before: number;
  missing_values_after: number;
  missing_values_filled: number;
  duplicates_removed: number;
  columns_transformed: string[];
  operations: CleaningOperation[];
  warnings: string[];
  before_preview: Record<string, unknown>[];
  after_preview: Record<string, unknown>[];
  cleaned_file_available: boolean;
  generated_at: string;
}

export interface AnomalyRun {
  id: number | null;
  dataset_id: string;
  generated_at: string;
  source: string;
  total_records: number;
  anomalies_detected: number;
  anomaly_percentage: number;
  contamination: number;
  n_estimators: number;
  random_state: number;
  features: string[];
  records_analyzed: number;
  records_excluded: number;
  anomalies: { row_number: number; anomaly_score: number; rank: number; values: Record<string, unknown> }[];
  anomalies_returned: number;
  anomalies_truncated: boolean;
  score_distribution: Bin[];
  feature_statistics: Record<string, Record<string, number | null>>;
  interpretation: string;
  disclaimer: string;
}

export interface Fact {
  label: string;
  value: unknown;
  method?: string;
}

export interface ChatAnswer {
  session_id: string;
  message_id: number;
  answer: string;
  mode: string;
  calculated_facts: Fact[];
  question_type: string;
  llm_error: string | null;
  note: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  message_metadata: {
    mode?: string;
    facts?: Fact[];
    table?: Record<string, unknown>[];
    columns_used?: string[];
    note?: string;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  dataset_id: string;
  dataset_name: string;
  activity_type: string;
  description: string;
  created_at: string;
}

export interface Overview {
  stats: {
    total_datasets: number;
    total_records: number;
    total_anomalies: number;
    datasets_with_analysis: number;
    total_analyses: number;
    total_chat_messages: number;
  };
  recent_datasets: Dataset[];
  recent_activity: Activity[];
}

export interface Health {
  status: string;
  database: string;
  version: string;
  llm_configured: boolean;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

const BASE = "/api/v1";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path.startsWith("/health") ? path : `${BASE}${path}`, init);
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    let code: string | undefined;
    try {
      const body = await response.json();
      message = body?.error?.message ?? message;
      code = body?.error?.code;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, response.status, code);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

const json = <T>(path: string, method: string, body: unknown) =>
  request<T>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const ds = (id: string) => `/datasets/${encodeURIComponent(id)}`;

export const api = {
  health: () => request<Health>("/health"),
  overview: () => request<Overview>("/overview"),

  datasets: () => request<{ items: Dataset[]; total: number }>("/datasets?limit=100"),
  dataset: (id: string) => request<DatasetDetail>(ds(id)),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<UploadResult>("/datasets/upload", { method: "POST", body: form });
  },
  remove: (id: string) => request<void>(ds(id), { method: "DELETE" }),
  preview: (id: string, limit: number, offset: number) =>
    request<Preview>(`${ds(id)}/preview?limit=${limit}&offset=${offset}`),

  profile: (id: string, refresh = false) => request<Profile>(`${ds(id)}/profile${refresh ? "?refresh=true" : ""}`),

  clean: (id: string, body: CleaningRequest) => json<CleaningResult>(`${ds(id)}/clean`, "POST", body),
  cleaningHistory: (id: string) => request<{ operations: CleaningOperation[] }>(`${ds(id)}/cleaning-history`),

  detect: (id: string, body: { contamination: number; n_estimators: number; features?: string[] | null }) =>
    json<AnomalyRun>(`${ds(id)}/anomalies`, "POST", body),
  latestAnomalies: (id: string) => request<AnomalyRun>(`${ds(id)}/anomalies`),
  anomalyHistory: (id: string) => request<{ items: { id: number }[] }>(`${ds(id)}/anomalies/history`),

  ask: (id: string, question: string, sessionId?: string | null) =>
    json<ChatAnswer>(`${ds(id)}/chat`, "POST", { question, session_id: sessionId ?? null }),
  chatHistory: (id: string, sessionId?: string) =>
    request<{ session_id: string | null; messages: ChatMessage[] }>(
      `${ds(id)}/chat/history${sessionId ? `?session_id=${sessionId}` : ""}`,
    ),
  chatSessions: (id: string) => request<{ items: ChatSession[] }>(`${ds(id)}/chat/sessions`),
  newChatSession: (id: string) => json<ChatSession>(`${ds(id)}/chat/sessions`, "POST", {}),

  reportUrl: (id: string, kind: "report" | "dataset.csv" | "anomalies.csv" | "quality.csv") =>
    `${BASE}${ds(id)}/${kind === "report" ? "report" : `report/${kind}`}`,
};
