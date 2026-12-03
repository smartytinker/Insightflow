// Small dependency-free SVG charts. Every chart has a text alternative via
// role="img" + aria-label, and values are exposed through <title> tooltips.
import { useId } from "react";

import type { Bin } from "../api";
import { fmtCell, fmtNumber } from "../format";

export function Histogram({ bins, label, height = 120 }: { bins: Bin[]; label: string; height?: number }) {
  const max = Math.max(1, ...bins.map((b) => b.count));
  const w = 100 / Math.max(1, bins.length);
  return (
    <figure>
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="h-28 w-full"
        role="img"
        aria-label={`Histogram of ${label}: ${bins.length} bins, tallest bin holds ${max} values`}
      >
        {bins.map((b, i) => {
          const h = (b.count / max) * (height - 4);
          return (
            <rect
              key={i}
              x={i * w + w * 0.08}
              y={height - h}
              width={w * 0.84}
              height={Math.max(h, b.count ? 1.5 : 0)}
              rx={0.8}
              className="fill-brand/80 transition hover:fill-brand"
            >
              <title>{`${fmtNumber(b.start)} – ${fmtNumber(b.end)}: ${b.count}`}</title>
            </rect>
          );
        })}
      </svg>
      {bins.length > 0 && (
        <figcaption className="mt-1 flex justify-between text-[11px] text-ink-faint tabular-nums">
          <span>{fmtNumber(bins[0].start)}</span>
          <span>{fmtNumber(bins[bins.length - 1].end)}</span>
        </figcaption>
      )}
    </figure>
  );
}

export function BarList({
  items,
  valueLabel = (v: number) => fmtNumber(v),
  tone = "brand",
}: {
  items: { label: string; value: number }[];
  valueLabel?: (value: number) => string;
  tone?: "brand" | "teal" | "alert";
}) {
  const max = Math.max(1e-9, ...items.map((i) => Math.abs(i.value)));
  const fill = { brand: "bg-brand/75", teal: "bg-teal/70", alert: "bg-alert/70" }[tone];
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-ink-soft" title={item.label}>
            {item.label}
          </span>
          <span className="h-2.5 rounded-full bg-rule/60">
            <span
              className={`block h-full rounded-full ${fill}`}
              style={{ width: `${(Math.abs(item.value) / max) * 100}%` }}
            />
          </span>
          <span className="w-16 text-right text-xs text-ink-faint tabular-nums">{valueLabel(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function LineChart({
  points,
  label,
}: {
  points: { period: string; value: number }[];
  label: string;
}) {
  const id = useId();
  const W = 1000;
  const H = 210;
  const pad = { l: 8, r: 8, t: 10, b: 22 };
  if (points.length < 2) return <p className="text-sm text-ink-faint">Not enough periods to draw a trend.</p>;
  const values = points.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(...values) || 1;
  const x = (i: number) => pad.l + (i / (points.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min || 1)) * (H - pad.t - pad.b);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const ticks = [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-brand)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--color-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="stroke-rule" />
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth={2} strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.period} cx={x(i)} cy={y(p.value)} r={3} className="fill-card stroke-brand" strokeWidth={1.5}>
          <title>{`${p.period}: ${fmtNumber(p.value)}`}</title>
        </circle>
      ))}
      {ticks.map((i) => (
        <text
          key={i}
          x={x(i)}
          y={H - 6}
          textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
          className="fill-ink-faint text-[13px]"
        >
          {points[i].period}
        </text>
      ))}
    </svg>
  );
}

/** Diverging blue/rose heatmap for a correlation matrix. */
export function Heatmap({ columns, matrix }: { columns: string[]; matrix: (number | null)[][] }) {
  const color = (v: number | null) => {
    if (v === null) return "transparent";
    const a = Math.min(1, Math.abs(v));
    return v >= 0 ? `rgb(79 70 229 / ${0.08 + a * 0.82})` : `rgb(225 29 72 / ${0.08 + a * 0.82})`;
  };
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-1 text-xs">
        <caption className="sr-only">Pearson correlation matrix</caption>
        <thead>
          <tr>
            <th />
            {columns.map((c) => (
              <th key={c} scope="col" className="max-w-24 truncate px-1 font-medium text-ink-faint" title={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={columns[i]}>
              <th scope="row" className="max-w-32 truncate pr-2 text-right font-medium text-ink-faint" title={columns[i]}>
                {columns[i]}
              </th>
              {row.map((v, j) => (
                <td
                  key={j}
                  className={`h-10 w-14 rounded text-center tabular-nums ${v !== null && Math.abs(v) > 0.55 ? "text-white" : "text-ink"}`}
                  style={{ background: color(v) }}
                >
                  {v === null ? "—" : v.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-ink-soft">
        <span>{label}</span>
        <span className="tabular-nums">{fmtCell(Math.round(pct * 100) / 100)}%</span>
      </div>
      <div className="h-2 rounded-full bg-rule/70" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full brand-gradient" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
