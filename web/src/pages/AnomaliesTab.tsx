import { useEffect, useState, type FormEvent } from "react";

import { api, type AnomalyRun } from "../api";
import { BarList, Histogram } from "../components/charts";
import { ErrorNote, Notice, RowsTable, Section, Skeleton, Stat } from "../components/ui";
import { fmtDate, fmtInt, fmtNumber } from "../format";
import { useDataset } from "./DatasetLayout";

export function AnomaliesTab() {
  const { dataset } = useDataset();
  const numeric = dataset.columns.filter((c) => c.kind === "numeric").map((c) => c.name);
  const [features, setFeatures] = useState<string[]>([]);
  const [contamination, setContamination] = useState(0.05);
  const [trees, setTrees] = useState(100);
  const [run, setRun] = useState<AnomalyRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .anomalyHistory(dataset.id)
      .then((h) => (h.items.length ? api.latestAnomalies(dataset.id).then(setRun) : setRun(null)))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [dataset.id]);

  async function detect(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setRun(await api.detect(dataset.id, { contamination, n_estimators: trees, features: features.length ? features : null }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const lift = run
    ? run.features
        .map((f) => {
          const mean = run.feature_statistics.mean?.[f];
          const std = run.feature_statistics.std?.[f];
          const am = run.feature_statistics.anomaly_mean?.[f];
          return { label: f, value: mean != null && std && am != null ? (am - mean) / std : 0 };
        })
        .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    : [];

  return (
    <div className="grid gap-6 xl:grid-cols-[20rem_1fr]">
      <form onSubmit={detect} className="card h-fit space-y-5 p-5">
        <p className="text-sm text-ink-soft">
          An <strong>Isolation Forest</strong> isolates each row with random splits; rows that isolate quickly score as outliers.
        </p>
        <fieldset>
          <legend className="label">Features (none = all numeric)</legend>
          {numeric.length ? (
            <div className="flex flex-wrap gap-1.5">
              {numeric.map((c) => {
                const on = features.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFeatures(on ? features.filter((f) => f !== c) : [...features, c])}
                    className={`rounded-md border px-2 py-1 font-mono text-xs ${on ? "border-brand bg-brand text-white" : "border-rule hover:border-brand/50"}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-amber-800">This dataset has no numeric columns to score.</p>
          )}
        </fieldset>
        <div>
          <label className="label" htmlFor="contamination">
            Expected outlier share · {(contamination * 100).toFixed(0)}%
          </label>
          <input id="contamination" type="range" min={0.01} max={0.25} step={0.01} value={contamination} onChange={(e) => setContamination(Number(e.target.value))} className="w-full accent-brand" />
        </div>
        <div>
          <label className="label" htmlFor="trees">
            Trees · {trees}
          </label>
          <input id="trees" type="range" min={50} max={400} step={50} value={trees} onChange={(e) => setTrees(Number(e.target.value))} className="w-full accent-brand" />
        </div>
        <ErrorNote message={error} />
        <button type="submit" className="btn btn-primary w-full" disabled={busy || !numeric.length}>
          {busy ? "Scoring rows…" : run ? "Run again" : "Detect anomalies"}
        </button>
      </form>

      <div className="min-w-0 space-y-6">
        {loading ? (
          <Skeleton className="h-80" />
        ) : !run ? (
          <Section title="No run yet">
            <p className="text-sm text-ink-soft">Choose settings and run detection to score every row of this dataset.</p>
          </Section>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Flagged" value={fmtInt(run.anomalies_detected)} hint={`${fmtNumber(run.anomaly_percentage)}% of rows`} />
              <Stat label="Rows scored" value={fmtInt(run.records_analyzed)} hint={run.records_excluded ? `${fmtInt(run.records_excluded)} excluded (missing)` : "none excluded"} />
              <Stat label="Features" value={run.features.length} hint={run.features.join(", ")} />
              <Stat label="Run" value={`#${run.id ?? "—"}`} hint={`${fmtDate(run.generated_at)} · ${run.source} copy`} />
            </div>
            <p className="text-sm leading-relaxed text-ink-soft">{run.interpretation}</p>
            <div className="grid gap-6 lg:grid-cols-2">
              <Section title="Score distribution">
                <Histogram bins={run.score_distribution} label="anomaly scores" />
                <p className="mt-2 text-xs text-ink-faint">Higher scores are more anomalous.</p>
              </Section>
              <Section title="How far flagged rows sit from the mean">
                <BarList items={lift} tone="alert" valueLabel={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}σ`} />
                <p className="mt-3 text-xs text-ink-faint">Mean of flagged rows minus the overall mean, in standard deviations.</p>
              </Section>
            </div>
            <Section
              title="Flagged rows"
              aside={run.anomalies_truncated ? <span className="text-xs text-ink-faint">showing top {run.anomalies_returned}</span> : undefined}
            >
              <div className="-m-4">
                <RowsTable
                  columns={Object.keys(run.anomalies[0]?.values ?? {})}
                  rows={run.anomalies.map((a) => ({ ...a.values, __score: a.anomaly_score, __row: a.row_number }))}
                  highlight={new Set(run.features)}
                  firstColumn={{ label: "Score · row", value: (r) => `${(r.__score as number).toFixed(3)} · ${r.__row as number}` }}
                />
              </div>
            </Section>
            <Notice tone="warn">{run.disclaimer}</Notice>
          </>
        )}
      </div>
    </div>
  );
}
