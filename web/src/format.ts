const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

export function fmtNumber(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (Math.abs(value) >= 100_000) return compact.format(value);
  return new Intl.NumberFormat("en", { maximumFractionDigits: digits }).format(value);
}

export const fmtInt = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : plain.format(Math.round(value));

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** Backend timestamps are UTC; some omit the offset. */
export function parseUtc(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

export function fmtDate(value: string): string {
  return parseUtc(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function fmtRelative(value: string): string {
  const seconds = (Date.now() - parseUtc(value).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (seconds < 60) return "just now";
  if (seconds < 3600) return rtf.format(-Math.round(seconds / 60), "minute");
  if (seconds < 86400) return rtf.format(-Math.round(seconds / 3600), "hour");
  return rtf.format(-Math.round(seconds / 86400), "day");
}

/** Render any cell value from the API (dates arrive as ISO strings). */
export function fmtCell(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "number") return plain.format(value);
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT00:00:00$/.test(value)) return value.slice(0, 10);
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export const humanize = (value: string) => value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const fmtDay = (value: string) => parseUtc(value).toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });
