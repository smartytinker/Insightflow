import { Link, NavLink, Outlet, useOutletContext, useParams } from "react-router-dom";

import { api, type DatasetDetail } from "../api";
import { ErrorNote, PageHeader, Skeleton, useLoad } from "../components/ui";
import { fmtBytes, fmtDate, fmtInt } from "../format";

const TABS = [
  ["preview", "Preview"],
  ["analytics", "Analytics"],
  ["clean", "Clean"],
  ["anomalies", "Anomalies"],
  ["assistant", "Assistant"],
  ["report", "Report"],
] as const;

export interface DatasetContext {
  dataset: DatasetDetail;
  /** Re-fetch metadata after an operation changes it (e.g. cleaning). */
  refresh: () => void;
}

export const useDataset = () => useOutletContext<DatasetContext>();

export function DatasetLayout() {
  const { id = "" } = useParams();
  const { data, error, reload } = useLoad(() => api.dataset(id), [id]);

  if (error) {
    return (
      <>
        <ErrorNote message={error} />
        <Link to="/datasets" className="btn">
          Back to datasets
        </Link>
      </>
    );
  }
  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-10" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-xs text-ink-faint">
        <Link to="/datasets" className="hover:text-ink">
          Datasets
        </Link>{" "}
        / <span className="text-ink-soft">{data.original_filename}</span>
      </nav>
      <PageHeader
        title={data.original_filename}
        subtitle={
          <>
            {fmtInt(data.cleaned_row_count ?? data.row_count)} rows · {data.column_count} columns · {fmtBytes(data.file_size)} · uploaded{" "}
            {fmtDate(data.upload_timestamp)}
            {data.is_cleaned && (
              <span className="ml-2 rounded-full bg-teal/10 px-2 py-0.5 text-xs font-medium text-teal">analysing cleaned copy</span>
            )}
          </>
        }
      />
      <nav aria-label="Dataset sections" className="mb-6 flex gap-1 overflow-x-auto border-b border-rule">
        {TABS.map(([path, label]) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `-mb-px border-b-2 px-3.5 py-2 text-sm font-medium whitespace-nowrap transition ${
                isActive ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-ink"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet context={{ dataset: data, refresh: reload } satisfies DatasetContext} />
    </>
  );
}
