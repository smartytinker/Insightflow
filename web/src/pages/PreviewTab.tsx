import { useState } from "react";

import { api } from "../api";
import { ErrorNote, RowsTable, Section, Skeleton, useLoad } from "../components/ui";
import { fmtInt, fmtNumber } from "../format";
import { useDataset } from "./DatasetLayout";

const PAGE = 25;
const KIND_STYLE: Record<string, string> = {
  numeric: "bg-brand/10 text-brand",
  datetime: "bg-sky/10 text-sky-700",
  categorical: "bg-teal/10 text-teal",
  boolean: "bg-amber-100 text-amber-800",
  other: "bg-rule text-ink-soft",
};

export function PreviewTab() {
  const { dataset } = useDataset();
  const [offset, setOffset] = useState(0);
  const { data, error, loading } = useLoad(() => api.preview(dataset.id, PAGE, offset), [dataset.id, offset, dataset.is_cleaned]);
  const total = data?.total_rows ?? dataset.cleaned_row_count ?? dataset.row_count;

  return (
    <div className="space-y-6">
      <Section title="Columns" aside={<span className="text-xs text-ink-faint">{dataset.columns.length} detected</span>}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {dataset.columns.map((c) => (
            <li key={c.name} className="rounded-lg border border-rule p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-sm font-medium" title={c.name}>
                  {c.name}
                </span>
                <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${KIND_STYLE[c.kind] ?? KIND_STYLE.other}`}>{c.kind}</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-faint">
                {fmtInt(c.unique_count)} unique ·{" "}
                <span className={c.missing_count ? "text-rose-600" : ""}>
                  {fmtInt(c.missing_count)} missing ({fmtNumber(c.missing_percentage)}%)
                </span>
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <section className="card overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-3">
          <h2 className="text-sm font-semibold">
            Rows <span className="font-normal text-ink-faint">({data?.source ?? (dataset.is_cleaned ? "cleaned" : "original")} copy)</span>
          </h2>
          <div className="flex items-center gap-2 text-xs text-ink-soft">
            <span className="tabular-nums">
              {total ? `${fmtInt(offset + 1)}–${fmtInt(Math.min(offset + PAGE, total))} of ${fmtInt(total)}` : "0 rows"}
            </span>
            <button type="button" className="btn px-2 py-1 text-xs" disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
              Previous
            </button>
            <button type="button" className="btn px-2 py-1 text-xs" disabled={offset + PAGE >= total || loading} onClick={() => setOffset(offset + PAGE)}>
              Next
            </button>
          </div>
        </header>
        <div className="p-0">
          <ErrorNote message={error} />
          {data ? (
            <div className={loading ? "opacity-60 transition" : ""}>
              <RowsTable columns={data.columns} rows={data.rows} firstColumn={{ label: "#", value: (_r, i) => offset + i + 1 }} />
            </div>
          ) : (
            <Skeleton className="m-4 h-64" />
          )}
        </div>
      </section>
    </div>
  );
}
