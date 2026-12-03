import { useEffect, useState, type ReactNode } from "react";

import { fmtCell } from "../format";

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function ErrorNote({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
      {message}
    </p>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  const style = tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-indigo-100 bg-indigo-50/60 text-indigo-950";
  return <div className={`rounded-lg border px-3 py-2 text-sm ${style}`}>{children}</div>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-rule/70 ${className}`} aria-hidden="true" />;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-ink-faint">{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-faint">{hint}</p>}
    </div>
  );
}

export function Section({ title, aside, children, className = "" }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {aside}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-faint">
      <span className="size-4 animate-spin rounded-full border-2 border-rule border-t-brand" aria-hidden="true" />
      {label}…
    </span>
  );
}

/** Scrollable table for arbitrary dataset rows. */
export function RowsTable({
  columns,
  rows,
  highlight,
  firstColumn,
}: {
  columns: string[];
  rows: Record<string, unknown>[];
  highlight?: Set<string>;
  firstColumn?: { label: string; value: (row: Record<string, unknown>, index: number) => ReactNode };
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-rule">
        <thead className="bg-paper/70">
          <tr>
            {firstColumn && <th className="th">{firstColumn.label}</th>}
            {columns.map((c) => (
              <th key={c} scope="col" className={`th ${highlight?.has(c) ? "text-brand" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-rule/70">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-paper/60">
              {firstColumn && <td className="td text-ink-faint tabular-nums">{firstColumn.value(row, i)}</td>}
              {columns.map((c) => {
                const v = row[c];
                const missing = v === null || v === undefined || v === "";
                return (
                  <td key={c} className={`td ${typeof v === "number" ? "num" : ""} ${highlight?.has(c) ? "bg-brand/5 font-medium" : ""}`}>
                    {missing ? <span className="text-xs text-rose-500/80 italic">null</span> : fmtCell(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Minimal data-loading hook with refetch. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    load()
      .then((value) => live && setData(value))
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, setData, reload: () => setTick((t) => t + 1) };
}
