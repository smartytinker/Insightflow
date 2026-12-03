import { Link } from "react-router-dom";

import { api } from "../api";
import { Empty, ErrorNote, PageHeader, Section, Skeleton, Stat, useLoad } from "../components/ui";
import { fmtInt, fmtRelative } from "../format";
import { UploadCard } from "./UploadCard";

const ACTIVITY_TAB: Record<string, string> = {
  anomaly_detection: "anomalies",
  cleaning: "clean",
  chat: "assistant",
  profile: "analytics",
  statistics: "analytics",
};

const STEPS = [
  ["Upload", "Validate a CSV: encoding, headers, duplicates and size limits."],
  ["Profile", "Statistics, distributions, correlations and a trend line."],
  ["Clean", "De-duplicate, fill gaps, convert types and tame outliers on a copy."],
  ["Detect", "Score every row with an Isolation Forest and rank outliers."],
  ["Ask", "Get answers computed directly from the data, with the method shown."],
];

export function OverviewPage() {
  const { data, error, loading } = useLoad(() => api.overview(), []);

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Upload a CSV, then profile, clean, score and question it — every number is computed from the stored data."
      />
      <ErrorNote message={error} />

      <ol className="mb-8 grid gap-3 sm:grid-cols-5">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="card relative overflow-hidden p-4">
            <span className="brand-gradient absolute inset-x-0 top-0 h-0.5" aria-hidden="true" />
            <p className="text-xs font-semibold text-brand tabular-nums">0{i + 1}</p>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {loading || !data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <Stat label="Datasets" value={fmtInt(data.stats.total_datasets)} />
            <Stat label="Records" value={fmtInt(data.stats.total_records)} hint="across all uploads" />
            <Stat label="Anomalies" value={fmtInt(data.stats.total_anomalies)} hint="latest run per dataset" />
            <Stat label="Questions answered" value={fmtInt(Math.floor(data.stats.total_chat_messages / 2))} />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Section title="Recent datasets" aside={<Link to="/datasets" className="text-xs font-medium text-brand hover:underline">All datasets</Link>}>
            {loading ? (
              <Skeleton className="h-32" />
            ) : data && data.recent_datasets.length ? (
              <ul className="-my-2 divide-y divide-rule">
                {data.recent_datasets.map((d) => (
                  <li key={d.id}>
                    <Link to={`/datasets/${d.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:text-brand">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{d.original_filename}</span>
                        <span className="text-xs text-ink-faint">
                          {fmtInt(d.cleaned_row_count ?? d.row_count)} rows · {d.column_count} columns · {fmtRelative(d.upload_timestamp)}
                        </span>
                      </span>
                      {d.is_cleaned && <span className="rounded-full bg-teal/10 px-2 py-0.5 text-xs font-medium text-teal">cleaned</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No datasets yet — upload one to get started.</Empty>
            )}
          </Section>
          <UploadCard />
        </div>

        <Section title="Recent activity">
          {loading ? (
            <Skeleton className="h-48" />
          ) : data && data.recent_activity.length ? (
            <ol className="relative space-y-4 border-l border-rule pl-5">
              {data.recent_activity.map((a, i) => (
                <li key={i} className="relative">
                  <span className="brand-gradient absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-card" aria-hidden="true" />
                  <Link to={`/datasets/${a.dataset_id}/${ACTIVITY_TAB[a.activity_type] ?? "preview"}`} className="group block">
                    <p className="text-sm font-medium group-hover:text-brand">{a.description}</p>
                    <p className="text-xs text-ink-faint">
                      {a.dataset_name} · {fmtRelative(a.created_at)}
                    </p>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>Activity appears here once you analyse, clean or question a dataset.</Empty>
          )}
        </Section>
      </div>
    </>
  );
}
