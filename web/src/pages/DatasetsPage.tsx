import { useState } from "react";
import { Link } from "react-router-dom";

import { api, type Dataset } from "../api";
import { Empty, ErrorNote, PageHeader, Skeleton, useLoad } from "../components/ui";
import { fmtBytes, fmtDate, fmtInt } from "../format";
import { UploadCard } from "./UploadCard";

export function DatasetsPage() {
  const { data, error, loading, reload } = useLoad(() => api.datasets(), []);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function remove(d: Dataset) {
    if (!window.confirm(`Delete “${d.original_filename}” and all of its analyses?`)) return;
    setDeleting(d.id);
    setActionError(null);
    try {
      await api.remove(d.id);
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <>
      <PageHeader title="Datasets" subtitle={data ? `${data.total} stored` : undefined} />
      <ErrorNote message={error ?? actionError} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="card min-w-0 overflow-hidden">
          {loading && !data ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : data && data.items.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-rule">
                <thead className="bg-paper/70">
                  <tr>
                    <th className="th">File</th>
                    <th className="th num">Rows</th>
                    <th className="th num">Columns</th>
                    <th className="th num">Size</th>
                    <th className="th">Status</th>
                    <th className="th">Uploaded</th>
                    <th className="th">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule/70">
                  {data.items.map((d) => (
                    <tr key={d.id} className="hover:bg-paper/60">
                      <td className="td">
                        <Link to={`/datasets/${d.id}`} className="font-medium text-ink hover:text-brand">
                          {d.original_filename}
                        </Link>
                      </td>
                      <td className="td num">
                        {fmtInt(d.cleaned_row_count ?? d.row_count)}
                        {d.is_cleaned && d.cleaned_row_count !== d.row_count && (
                          <span className="ml-1 text-xs text-ink-faint">/ {fmtInt(d.row_count)}</span>
                        )}
                      </td>
                      <td className="td num">{d.column_count}</td>
                      <td className="td num">{fmtBytes(d.file_size)}</td>
                      <td className="td">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${d.is_cleaned ? "bg-teal/10 text-teal" : "bg-brand/10 text-brand"}`}>
                          {d.is_cleaned ? "cleaned" : d.processing_status}
                        </span>
                      </td>
                      <td className="td text-ink-soft">{fmtDate(d.upload_timestamp)}</td>
                      <td className="td text-right">
                        <button type="button" className="btn btn-danger px-2.5 py-1 text-xs" disabled={deleting === d.id} onClick={() => void remove(d)}>
                          {deleting === d.id ? "Deleting…" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No datasets yet.</Empty>
          )}
        </div>
        <UploadCard onUploaded={reload} />
      </div>
    </>
  );
}
