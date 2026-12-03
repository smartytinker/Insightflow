import { api } from "../api";
import { Section } from "../components/ui";
import { useDataset } from "./DatasetLayout";

export function ReportTab() {
  const { dataset } = useDataset();
  const downloads = [
    {
      kind: "report" as const,
      title: "Consolidated report (JSON)",
      text: "Dataset metadata, cleaning history, profile, latest anomaly run and assistant activity in one document.",
    },
    {
      kind: "dataset.csv" as const,
      title: `${dataset.is_cleaned ? "Cleaned" : "Original"} dataset (CSV)`,
      text: "The version currently used for analysis.",
    },
    { kind: "quality.csv" as const, title: "Data quality (CSV)", text: "Per-column type, missing values and unique counts." },
    { kind: "anomalies.csv" as const, title: "Anomalies (CSV)", text: "Flagged rows from the latest detection run with their scores." },
  ];
  return (
    <Section title="Exports">
      <ul className="grid gap-3 sm:grid-cols-2">
        {downloads.map((d) => (
          <li key={d.kind}>
            <a
              href={api.reportUrl(dataset.id, d.kind)}
              download
              className="group flex h-full items-start gap-3 rounded-lg border border-rule p-4 transition hover:border-brand/60 hover:bg-brand/5"
            >
              <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>
                <span className="block font-medium group-hover:text-brand">{d.title}</span>
                <span className="text-sm text-ink-soft">{d.text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink-faint">The anomalies export needs at least one detection run; otherwise it returns an explanatory error.</p>
    </Section>
  );
}
