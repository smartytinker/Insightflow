import { useState } from "react";

import { api, type Profile } from "../api";
import { BarList, Heatmap, Histogram, LineChart, Meter } from "../components/charts";
import { Empty, ErrorNote, Notice, Section, Skeleton, Stat, useLoad } from "../components/ui";
import { fmtBytes, fmtCell, fmtDay, fmtInt, fmtNumber } from "../format";
import { useDataset } from "./DatasetLayout";

export function AnalyticsTab() {
  const { dataset } = useDataset();
  const [refresh, setRefresh] = useState(false);
  const { data, error, loading, reload } = useLoad(() => api.profile(dataset.id, refresh), [dataset.id, dataset.is_cleaned, refresh]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-3xl text-sm leading-relaxed text-ink-soft">{data.summary}</p>
        <button
          type="button"
          className="btn text-xs"
          disabled={loading}
          onClick={() => (refresh ? reload() : setRefresh(true))}
          title="Recompute the profile instead of using the cached analysis"
        >
          {loading ? "Recomputing…" : "Recompute"}
        </button>
      </div>
      <Overview p={data} />

      {data.quality_issues.length > 0 && (
        <Notice tone="warn">
          <p className="mb-1 font-semibold">Data quality notes</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {data.quality_issues.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </Notice>
      )}

      {data.time_series && (
        <Section
          title={`${data.time_series.aggregation} of ${data.time_series.metric_column} by ${data.time_series.granularity}`}
          aside={<span className="text-xs text-ink-faint">date column: {data.time_series.date_column}</span>}
        >
          <LineChart
            points={data.time_series.points}
            label={`${data.time_series.aggregation} of ${data.time_series.metric_column} per ${data.time_series.granularity}, ${data.time_series.points.length} periods`}
          />
        </Section>
      )}

      {data.numeric_columns.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold">Numeric columns</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.numeric_columns.map((c) => (
              <article key={c.name} className="card p-4">
                <header className="mb-2 flex items-baseline justify-between gap-2">
                  <h3 className="truncate font-mono text-sm font-semibold">{c.name}</h3>
                  {c.outlier_count > 0 && (
                    <span className="rounded bg-alert/10 px-1.5 py-0.5 text-[11px] font-medium text-alert">{c.outlier_count} IQR outliers</span>
                  )}
                </header>
                <Histogram bins={c.histogram} label={c.name} />
                <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
                  {(
                    [
                      ["mean", c.mean],
                      ["median", c.median],
                      ["std", c.std],
                      ["min", c.minimum],
                      ["max", c.maximum],
                      ["skew", c.skewness],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-ink-faint">{k}</dt>
                      <dd className="font-medium tabular-nums">{fmtNumber(v)}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {data.correlations && data.correlations.columns.length > 1 && (
          <Section title="Correlation matrix">
            <Heatmap columns={data.correlations.columns} matrix={data.correlations.matrix} />
            {data.top_correlations.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm">
                {data.top_correlations.slice(0, 4).map((c) => (
                  <li key={`${c.column_a}-${c.column_b}`} className="flex justify-between gap-3">
                    <span className="text-ink-soft">
                      <span className="font-mono">{c.column_a}</span> ↔ <span className="font-mono">{c.column_b}</span>
                    </span>
                    <span className="tabular-nums">
                      {c.correlation.toFixed(2)} <span className="text-xs text-ink-faint">{c.strength}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
        {data.datetime_columns.length > 0 && (
          <Section title="Date columns">
            <ul className="space-y-3 text-sm">
              {data.datetime_columns.map((d) => (
                <li key={d.name}>
                  <p className="font-mono font-medium">{d.name}</p>
                  <p className="text-xs text-ink-faint">
                    {d.minimum ? fmtDay(d.minimum) : "—"} → {d.maximum ? fmtDay(d.maximum) : "—"} · {fmtNumber(d.span_days, 0)} days ·{" "}
                    {fmtInt(d.missing_count)} missing
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      {data.categorical_columns.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold">Categorical columns</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.categorical_columns.map((c) => (
              <article key={c.name} className="card p-4">
                <header className="mb-3 flex items-baseline justify-between gap-2">
                  <h3 className="truncate font-mono text-sm font-semibold">{c.name}</h3>
                  <span className="text-xs text-ink-faint">{fmtInt(c.unique_count)} unique</span>
                </header>
                {c.top_values.length ? (
                  <BarList
                    tone="teal"
                    items={c.top_values.slice(0, 6).map((v) => ({ label: fmtCell(v.value), value: v.percentage }))}
                    valueLabel={(v) => `${fmtNumber(v, 1)}%`}
                  />
                ) : (
                  <Empty>No values</Empty>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Overview({ p }: { p: Profile }) {
  const o = p.overview;
  const completeness = 100 - o.missing_percentage;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Rows" value={fmtInt(o.row_count)} hint={`${fmtInt(o.duplicate_rows)} exact duplicates`} />
      <Stat
        label="Columns"
        value={o.column_count}
        hint={`${o.numeric_column_count} numeric · ${o.categorical_column_count} categorical · ${o.datetime_column_count} date`}
      />
      <Stat label="Missing cells" value={fmtInt(o.missing_cells)} hint={`${p.quality.columns_with_missing_values.length} columns affected`} />
      <div className="card flex flex-col justify-center gap-3 p-4">
        <Meter value={completeness} label="Completeness" />
        <p className="text-xs text-ink-faint">In memory: {fmtBytes(o.memory_usage_bytes)}</p>
      </div>
    </div>
  );
}
