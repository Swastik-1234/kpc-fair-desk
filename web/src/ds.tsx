import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { REP_COLOR, REP_NAME, firstName, repId } from "./lib/format.ts";

/* ------------------------------------------------------------------ icons (1.6px stroke, 16px grid) */
const P: Record<string, string> = {
  inbox: "M3 12.5 5.5 5h13l2.5 7.5V19H3zM3 12.5h5l1.5 2h5l1.5-2h5",
  building: "M4 20V5a1 1 0 0 1 1-1h9v16M14 9h5a1 1 0 0 1 1 1v10M3 20h18M7.5 8h3M7.5 11.5h3M7.5 15h3",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.4-3.4 2.9-5.5 6-5.5s5.6 2.1 6 5.5M16 4.6a3.5 3.5 0 0 1 0 6.3M18.2 14.8c1.6.7 2.6 2.4 2.8 5.2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  checkCircle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.3l2.7 2.7L16 9.6",
  calendar: "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8.5 3v4M15.5 3v4",
  chart: "M5 20V11M10.5 20V5M16 20v-6M21 20H3",
  plug: "M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0zM12 16v5",
  shield: "M12 3l7.5 3v5.5c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V6zM9 12l2 2 4-4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5",
  sparkle: "M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z",
  send: "M4.5 12 20 4.5 15.5 20l-3-6.5zM12.5 13.5 20 4.5",
  x: "M6 6l12 12M18 6 6 18",
  chevron: "M9 6l6 6-6 6",
  chevronDown: "M6 9l6 6 6-6",
  back: "M15 6l-6 6 6 6",
  edit: "M4 20h4L19.5 8.5a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4 16zM14 6l4 4",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  alert: "M12 4 21 19.5H3zM12 10v4M12 16.8v.2",
  merge: "M7 4v5a5 5 0 0 0 5 5h5M17 10l3 4-3 4M7 20v-6",
  split: "M12 4v6M12 10 6 16v4M12 10l6 6v4",
  snow: "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  camera: "M4 8h3l2-2.5h6L17 8h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  mic: "M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  stack: "M4 8h12v11H4zM8 5h12v11",
  home: "M4 11 12 4l8 7v9H4zM9.5 20v-5.5h5V20",
  chat: "M4 5h16v11H9l-5 4z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  board: "M4 4h5v16H4zM10.5 4h5v10h-5zM17 4h3v7h-3z",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  sync: "M20 12a8 8 0 0 1-14.3 5M4 12a8 8 0 0 1 14.3-5M18.5 3v4h-4M5.5 21v-4h4",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  whatsapp: "M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.3zM9.5 9.5c.3 2.2 2.2 4.4 5 5",
  note: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  file: "M6 3h9l4 4v14H6zM14 3v5h5",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.1 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.9 10H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1.5v2M12 20.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1.5 12h2M20.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  telegram: "M21 4 3 11l6 2 2 6 3-4 5 4z",
  sheet: "M5 3h14v18H5zM5 9h14M5 15h14M11 3v18",
  plus: "M12 5v14M5 12h14",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  pause: "M8 5v14M16 5v14",
  play: "M8 5.5v13l10.5-6.5z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z",
};
export type IconName = keyof typeof P;
export function Icon({ name, size = 16, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <svg className={`ico ${className}`} viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={P[name]} /></svg>;
}

/* ------------------------------------------------------------------ people and labels */
export function Avatar({ who, size }: { who: string; size?: "lg" }) {
  const id = repId(who);
  const name = REP_NAME[id] ?? who;
  const initials = name.split(/\s+/).map((x) => x[0]?.toUpperCase() ?? "").join("").slice(0, 2);
  return <span className={`avatar ${size ?? ""}`} style={{ background: REP_COLOR[id] ?? "#71717a" }} title={name}>{initials}</span>;
}
export function Who({ who, sub }: { who: string; sub?: ReactNode }) {
  return <span className="who"><Avatar who={who} /><span>{firstName(who)}{sub ? <span className="muted"> {sub}</span> : null}</span></span>;
}
export function CoLogo({ name, size }: { name: string | null | undefined; size?: "lg" }) {
  return <span className={`avatar co ${size ?? ""}`} aria-hidden>{(name ?? "?").replace(/^(M\/s\.?|The)\s+/i, "").slice(0, 1).toUpperCase()}</span>;
}
export function Tier({ tier }: { tier: string | null | undefined }) {
  if (!tier) return <span className="faint">—</span>;
  return <span className={`tier ${tier}`}><i />{tier === "NOT_A_LEAD" ? "Not a lead" : tier[0] + tier.slice(1).toLowerCase()}</span>;
}
const STAGE_TONE: Record<string, string> = { new: "", attempting: "amber", connected: "blue", qualified: "green", disqualified: "outline", settle: "red" };
const STAGE_TEXT: Record<string, string> = { new: "New", attempting: "Attempting", connected: "Connected", qualified: "Meeting booked", disqualified: "Not a lead", settle: "Settle first" };
export function Stage({ stage }: { stage: string }) { return <span className={`badge ${STAGE_TONE[stage] ?? ""}`}><span className="dot" />{STAGE_TEXT[stage] ?? stage}</span>; }
export function Kbd({ children }: { children: ReactNode }) { return <kbd>{children}</kbd>; }
export function Empty({ icon = "checkCircle", title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return <div className="empty"><span className="ico"><Icon name={icon} size={18} /></span><b>{title}</b>{children ? <span>{children}</span> : null}</div>;
}

/* ------------------------------------------------------------------ toasts with undo (Z) */
type Toast = { id: number; text: string; tone: "ok" | "bad"; undo?: () => void };
type Push = (text: string, tone?: "ok" | "bad", undo?: () => void) => void;
const ToastCtx = createContext<Push>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback<Push>((text, tone = "ok", undo) => {
    const id = Date.now() + Math.random();
    setList((L) => [...L.slice(-2), { id, text, tone, undo }]);
    setTimeout(() => setList((L) => L.filter((t) => t.id !== id)), undo ? 8000 : 4000);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
      setList((L) => { const t = [...L].reverse().find((x) => x.undo); if (!t) return L; t.undo!(); return L.filter((x) => x.id !== t.id); });
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">{list.map((t) => <div key={t.id} className={`toast ${t.tone}`}><Icon name={t.tone === "ok" ? "check" : "alert"} />{t.text}{t.undo ? <button onClick={() => { t.undo!(); setList((L) => L.filter((x) => x.id !== t.id)); }}>Undo <Kbd>Z</Kbd></button> : null}</div>)}</div>
    </ToastCtx.Provider>
  );
}

export function isTyping(e: Event): boolean {
  const t = e.target as HTMLElement | null;
  return !!t?.closest?.("input, textarea, select, [contenteditable=true], .cmdk");
}
/** Desk shortcuts are off while the rep app is showing (the desk stays mounted behind it). */
const deskHidden = () => location.pathname.startsWith("/rep");

/** Single-key shortcuts that never fire while typing or with a modifier held. */
export function useKeys(map: Record<string, (e: KeyboardEvent) => void>, deps: unknown[] = []) {
  const ref = useRef(map); ref.current = map;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e) || deskHidden()) return;
      const fn = ref.current[e.key] ?? ref.current[e.key.toLowerCase()];
      if (fn) { e.preventDefault(); fn(e); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ------------------------------------------------------------------ command palette (⌘K) */
export interface Cmd { id: string; label: string; hint?: string; group: string; icon?: IconName; run: () => void }
export function CommandPalette({ commands }: { commands: Cmd[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (deskHidden()) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setQ(""); setI(0); }
      else if (e.key === "/" && !isTyping(e) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setOpen(true); setQ(""); setI(0); }
      else if (e.key === "Escape") setOpen(false);
    };
    const o = () => { setOpen(true); setQ(""); setI(0); };
    addEventListener("keydown", k); addEventListener("fd:cmdk", o);
    return () => { removeEventListener("keydown", k); removeEventListener("fd:cmdk", o); };
  }, []);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 0); }, [open]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const hits = commands.filter((c) => !t || `${c.label} ${c.hint ?? ""} ${c.group}`.toLowerCase().includes(t));
    return (t ? hits : hits.filter((c) => c.group !== "People")).slice(0, 14);
  }, [q, commands]);
  if (!open) return null;
  const run = (c?: Cmd) => { if (!c) return; setOpen(false); c.run(); };
  return (
    <>
      <div className="scrim" onClick={() => setOpen(false)} />
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Command palette">
        <input ref={input} value={q} placeholder="Search companies, people, or type a command…" aria-label="Search"
          onChange={(e) => { setQ(e.target.value); setI(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(shown.length - 1, x + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
            if (e.key === "Enter") run(shown[i]);
          }} />
        <ul role="listbox">
          {shown.length === 0 ? <li className="muted">No results for “{q}”</li> : shown.map((c, k) => (
            <li key={c.id} role="option" aria-selected={k === i} className={k === i ? "on" : ""} onMouseMove={() => setI(k)} onClick={() => run(c)}>
              <span className="g">{c.group}</span>{c.icon ? <Icon name={c.icon} /> : null}<span className="trunc">{c.label}</span>{c.hint ? <span className="h trunc">{c.hint}</span> : null}
            </li>
          ))}
        </ul>
        <div className="cmdk-foot"><span><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span><span><Kbd>↵</Kbd> open</span><span><Kbd>esc</Kbd> close</span></div>
      </div>
    </>
  );
}

/** Bold and inline code from agent replies, as React nodes (never raw HTML). */
export function Md({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return <span className="md">{parts.map((p, i) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={i}>{p.slice(1, -1)}</code> : p)}</span>;
}

/** Answer box for an agent question with no fixed options (eve ask_question without choices). */
export function FreeAnswer({ disabled, onAnswer }: { disabled: boolean; onAnswer: (text: string) => void }) {
  const [t, setT] = useState("");
  return (
    <div className="row">
      <input className="input" style={{ height: 30 }} value={t} placeholder="Type your answer…" onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && t.trim()) { onAnswer(t.trim()); setT(""); } }} />
      <button className="btn primary sm" disabled={disabled || !t.trim()} onClick={() => { onAnswer(t.trim()); setT(""); }}>Reply</button>
    </div>
  );
}

/** A number that settles into place the first time it appears (and again when it changes). */
export function CountUp({ value, ms = 600 }: { value: number; ms?: number }) {
  const [n, setN] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); from.current = value; return; }
    const start = performance.now(), a = from.current, b = value;
    let raf = 0;
    const step = (t: number) => { const p = Math.min(1, (t - start) / ms); const e = 1 - Math.pow(1 - p, 3); setN(Math.round(a + (b - a) * e)); if (p < 1) raf = requestAnimationFrame(step); else from.current = b; };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <span className="count-up">{n.toLocaleString("en-IN")}</span>;
}

/** Full-screen photo viewer: click any card photo; Esc or click to close. */
export function Lightbox() {
  const [img, setImg] = useState<{ src: string; cap?: string } | null>(null);
  useEffect(() => {
    const o = (e: Event) => setImg((e as CustomEvent<{ src: string; cap?: string }>).detail);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setImg(null); };
    addEventListener("fd:zoom", o); addEventListener("keydown", k);
    return () => { removeEventListener("fd:zoom", o); removeEventListener("keydown", k); };
  }, []);
  if (!img) return null;
  return <div className="lightbox" role="dialog" aria-modal="true" aria-label="Card photo" onClick={() => setImg(null)}><img src={img.src} alt={img.cap ?? "Card photo"} />{img.cap ? <span className="cap">{img.cap}</span> : null}</div>;
}
export const zoom = (src: string, cap?: string) => dispatchEvent(new CustomEvent("fd:zoom", { detail: { src, cap } }));

/** The business card as the identity (Sansan): a small photo of the card, falling back to a letter mark. */
export function CardThumb({ captureId, name, size = "sm" }: { captureId?: string | null; name: string | null | undefined; size?: "sm" | "lg" }) {
  const [ok, setOk] = useState(true);
  if (!captureId || !ok) return <CoLogo name={name} size={size === "lg" ? "lg" : undefined} />;
  const src = `/api/photo/${captureId}`;
  return <img className={`thumb ${size}`} src={src} alt="" loading="lazy" onError={() => setOk(false)} onClick={(e) => { e.stopPropagation(); zoom(src, name ?? undefined); }} title="Open the card photo" />;
}

/** Donut chart for a small category mix (≤ 7 slices), with its legend. */
export function Donut({ data, labels, colors }: { data: Record<string, number>; labels: Record<string, string>; colors: Record<string, string> }) {
  const e = Object.entries(data).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = e.reduce((s, [, v]) => s + v, 0) || 1;
  const r = 38, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 100 100" width="132" height="132" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--bg-muted)" strokeWidth="14" />
        {e.map(([k, v]) => { const len = (v / total) * c; const el = <circle key={k} cx="50" cy="50" r={r} fill="none" stroke={colors[k] ?? "var(--fg-faint)"} strokeWidth="14" strokeDasharray={`${Math.max(0, len - 1.5)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" className="donut-s" />; off += len; return el; })}
        <text x="50" y="48" textAnchor="middle" className="donut-n">{total}</text>
        <text x="50" y="62" textAnchor="middle" className="donut-l">companies</text>
      </svg>
      <ul>{e.map(([k, v]) => <li key={k}><i style={{ background: colors[k] ?? "var(--fg-faint)" }} />{labels[k] ?? k}<b>{v}</b></li>)}</ul>
    </div>
  );
}
