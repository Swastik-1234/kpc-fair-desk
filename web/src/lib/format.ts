// Formatting and team helpers shared by the desk and the rep app. Dates are IST throughout.

export const REPS = ["neha", "anil", "deepak", "ravi"] as const;
export type Rep = (typeof REPS)[number];
export const REP_NAME: Record<string, string> = { neha: "Neha Bansal", anil: "Anil Patel", deepak: "Deepak Iyer", ravi: "Ravi Solanki" };
export const REP_ROLE: Record<string, string> = { neha: "Sales head", anil: "Sales", deepak: "Sales", ravi: "Sales" };
export const REP_COLOR: Record<string, string> = { neha: "#3b5bdb", anil: "#8b5cf6", deepak: "#d9480f", ravi: "#0c8599" };
const NAME_TO_REP: Record<string, string> = Object.fromEntries(Object.entries(REP_NAME).map(([k, v]) => [v, k]));
export const repId = (x: string) => NAME_TO_REP[x] ?? x;
export const firstName = (x: string) => (REP_NAME[repId(x)] ?? x).split(" ")[0] ?? x;

export const istToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
export const istDay = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 10);
export const plusDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export const inr = (n: number | null | undefined) => (n == null ? "—" : n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : `₹${Math.round(n).toLocaleString("en-IN")}`);

export function fmtDate(d: string | null | undefined, opts: { weekday?: boolean } = {}): string {
  if (!d) return "—";
  const dt = new Date(`${d.slice(0, 10)}T00:00:00`);
  const other = dt.getFullYear() !== new Date().getFullYear();
  return dt.toLocaleDateString("en-IN", { weekday: opts.weekday === false || other ? undefined : "short", day: "numeric", month: "short", year: other ? "numeric" : undefined });
}
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });

export function relDays(d: string, today = istToday()): string {
  const n = Math.round((Date.parse(d) - Date.parse(today)) / 86_400_000);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n < 0 ? `${-n}d late` : `in ${n}d`;
}

/** "just now", "12m", "3h", "yesterday", "4 Dec" */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172_800) return "yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** A promise's date as a person would say it: a firm date, or a month window "to confirm". */
export function dueLabel(c: { due: string | null; dueWindow: { from: string; to: string } | null }, today = istToday()): { main: string; sub: string; late: boolean } {
  if (c.due) return { main: fmtDate(c.due), sub: relDays(c.due, today), late: c.due < today };
  if (c.dueWindow) {
    const f = new Date(`${c.dueWindow.from}T00:00:00`), t = new Date(`${c.dueWindow.to}T00:00:00`);
    const month = (d: Date) => d.toLocaleDateString("en-IN", { month: "short", year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
    const whole = f.getDate() === 1 && t.getMonth() === f.getMonth();
    return { main: whole ? month(f) : `${f.getDate()}–${t.getDate()} ${month(t)}`, sub: "window · to confirm", late: c.dueWindow.to < today };
  }
  return { main: "No date", sub: "ask the owner", late: false };
}

export const CATEGORY: Record<string, string> = { buyer: "Buyer", export_buyer: "Export buyer", supplier: "Supplier", competitor: "Competitor", competitor_channel: "Competitor's channel", service_provider: "Service provider", unknown: "Unclassified" };
export const KIND: Record<string, string> = { sample: "Sample", quote: "Quote", call: "Call", visit: "Visit", documents: "Documents", meeting: "Meeting", other: "Other" };

export function downloadCsv(name: string, header: string[], rows: unknown[][]) {
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob([[header, ...rows].map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}
