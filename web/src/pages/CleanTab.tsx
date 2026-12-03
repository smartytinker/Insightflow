import { useState, type FormEvent } from "react";

import { api, type CleaningRequest, type CleaningResult, type Conversion, type MissingStrategy } from "../api";
import { ErrorNote, Notice, RowsTable, Section, Stat, useLoad } from "../components/ui";
import { fmtDate, fmtInt, humanize } from "../format";
import { useDataset } from "./DatasetLayout";

const MISSING: [MissingStrategy, string][] = [
  ["none", "Leave missing values"],
  ["drop_rows", "Drop rows with missing values"],
  ["fill_median", "Fill numeric with median"],
  ["fill_mean", "Fill numeric with mean"],
  ["fill_mode", "Fill with most frequent value"],
  ["fill_zero", "Fill numeric with 0"],
  ["fill_constant", "Fill with a constant…"],
];
const CONVERSIONS: Conversion[] = ["numeric", "datetime", "string", "category", "boolean"];

const DEFAULTS: CleaningRequest = {
  drop_duplicates: true,
  missing_strategy: "none",
  fill_value: null,
  normalize_columns: true,
  column_case: "snake",
  drop_columns: [],
  outlier_action: "none",
  outlier_columns: [],
  outlier_iqr_multiplier: 1.5,
};

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-ink-faint">{hint}</span>}
      </span>
    </label>
  );
}

function ColumnPicker({ columns, selected, onChange, legend }: { columns: string[]; selected: string[]; onChange: (v: string[]) => void; legend: string }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {columns.map((c) => {
          const on = selected.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? selected.filter((s) => s !== c) : [...selected, c])}
              className={`rounded-md border px-2 py-1 font-mono text-xs transition ${on ? "border-brand bg-brand text-white" : "border-rule hover:border-brand/50"}`}
            >
              {c}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function CleanTab() {
  const { dataset, refresh } = useDataset();
  const columns = dataset.original_columns.length ? dataset.original_columns : dataset.columns.map((c) => c.name);
  const numeric = new Set(dataset.columns.filter((c) => c.kind === "numeric").map((c) => c.name));
  const outlierCandidates = columns.filter((c) => numeric.has(c));
  const [form, setForm] = useState<CleaningRequest>(DEFAULTS);
  const [conversions, setConversions] = useState<Record<string, Conversion | "">>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CleaningResult | null>(null);
  const history = useLoad(() => api.cleaningHistory(dataset.id), [dataset.id, result]);

  const set = <K extends keyof CleaningRequest>(key: K, value: CleaningRequest[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const type_conversions = Object.fromEntries(Object.entries(conversions).filter(([, v]) => v)) as Record<string, Conversion>;
    const body: CleaningRequest = {
      ...form,
      type_conversions,
      fill_value: form.missing_strategy === "fill_constant" ? form.fill_value ?? "" : null,
    };
    try {
      const r = await api.clean(dataset.id, body);
      setResult(r);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[24rem_1fr]">
      <form onSubmit={submit} className="card h-fit space-y-5 p-5">
        <Notice>
          Cleaning always starts from the <strong>original upload</strong> and writes a separate cleaned copy. Analytics, anomalies and the
          assistant then use the cleaned copy.
        </Notice>
        <Toggle checked={form.drop_duplicates} onChange={(v) => set("drop_duplicates", v)} label="Remove exact duplicate rows" hint="Keeps the first occurrence" />

        <div>
          <label className="label" htmlFor="missing">
            Missing values
          </label>
          <select id="missing" className="field" value={form.missing_strategy} onChange={(e) => set("missing_strategy", e.target.value as MissingStrategy)}>
            {MISSING.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          {form.missing_strategy === "fill_constant" && (
            <input
              aria-label="Constant fill value"
              className="field mt-2"
              placeholder="e.g. Unknown"
              value={String(form.fill_value ?? "")}
              onChange={(e) => set("fill_value", e.target.value)}
            />
          )}
        </div>

        <details className="group">
          <summary className="label cursor-pointer select-none">Type conversions (optional)</summary>
          <div className="mt-2 space-y-1.5">
            {columns.map((c) => (
              <div key={c} className="flex items-center justify-between gap-3">
                <label htmlFor={`conv-${c}`} className="truncate font-mono text-xs">
                  {c}
                </label>
                <select
                  id={`conv-${c}`}
                  className="field w-32 py-1 text-xs"
                  value={conversions[c] ?? ""}
                  onChange={(e) => setConversions((v) => ({ ...v, [c]: e.target.value as Conversion | "" }))}
                >
                  <option value="">keep</option>
                  {CONVERSIONS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </details>

        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="outliers">
              Outliers (IQR rule)
            </label>
            <select id="outliers" className="field" value={form.outlier_action} onChange={(e) => set("outlier_action", e.target.value as CleaningRequest["outlier_action"])}>
              <option value="none">Leave outliers</option>
              <option value="clip">Clip to the IQR fences</option>
              <option value="remove">Remove rows outside the fences</option>
            </select>
          </div>
          {form.outlier_action !== "none" && (
            <>
              <ColumnPicker legend="Apply to (none = all numeric)" columns={outlierCandidates} selected={form.outlier_columns} onChange={(v) => set("outlier_columns", v)} />
              <div>
                <label className="label" htmlFor="iqr">
                  IQR multiplier · {form.outlier_iqr_multiplier}
                </label>
                <input
                  id="iqr"
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={form.outlier_iqr_multiplier}
                  onChange={(e) => set("outlier_iqr_multiplier", Number(e.target.value))}
                  className="w-full accent-brand"
                />
              </div>
            </>
          )}
        </div>

        <ColumnPicker legend="Drop columns" columns={columns} selected={form.drop_columns} onChange={(v) => set("drop_columns", v)} />

        <div className="space-y-2">
          <Toggle checked={form.normalize_columns} onChange={(v) => set("normalize_columns", v)} label="Normalise column names" hint="Trim whitespace and fix casing" />
          {form.normalize_columns && (
            <select aria-label="Column name case" className="field" value={form.column_case} onChange={(e) => set("column_case", e.target.value as CleaningRequest["column_case"])}>
              <option value="snake">snake_case</option>
              <option value="lower">lower case</option>
              <option value="preserve">preserve case</option>
            </select>
          )}
        </div>

        <ErrorNote message={error} />
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Cleaning…" : "Run cleaning"}
        </button>
      </form>

      <div className="min-w-0 space-y-6">
        {result ? (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Rows" value={`${fmtInt(result.original_row_count)} → ${fmtInt(result.final_row_count)}`} />
              <Stat label="Columns" value={`${result.original_column_count} → ${result.final_column_count}`} />
              <Stat label="Duplicates removed" value={fmtInt(result.duplicates_removed)} />
              <Stat label="Missing cells" value={`${fmtInt(result.missing_values_before)} → ${fmtInt(result.missing_values_after)}`} />
            </div>
            {result.warnings.length > 0 && (
              <Notice tone="warn">
                <ul className="list-disc space-y-0.5 pl-5">
                  {result.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Notice>
            )}
            <Section title="Before (first rows of the original)">
              <RowsTable columns={Object.keys(result.before_preview[0] ?? {})} rows={result.before_preview} />
            </Section>
            <Section title="After (first rows of the cleaned copy)">
              <RowsTable columns={Object.keys(result.after_preview[0] ?? {})} rows={result.after_preview} />
            </Section>
          </>
        ) : (
          <Section title="How it works">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
              <li>Drop selected columns, then apply type conversions.</li>
              <li>Remove exact duplicate rows.</li>
              <li>Handle missing values with the chosen strategy (numeric-only strategies skip text columns and say so).</li>
              <li>Clip or remove outliers beyond Q1 − k·IQR / Q3 + k·IQR.</li>
              <li>Normalise column names last, so options above use the original names.</li>
            </ol>
          </Section>
        )}

        <Section title="Cleaning history">
          {history.data && history.data.operations.length ? (
            <ul className="divide-y divide-rule text-sm">
              {history.data.operations.map((op) => (
                <li key={op.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                  <span>
                    <span className="font-medium">{humanize(op.operation_type)}</span>{" "}
                    <span className="font-mono text-xs break-all text-ink-faint">{JSON.stringify(op.operation_details)}</span>
                  </span>
                  <span className="text-xs text-ink-faint">
                    {fmtInt(op.records_affected)} affected · {fmtDate(op.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-faint">No cleaning has been run on this dataset yet.</p>
          )}
        </Section>
      </div>
    </div>
  );
}
