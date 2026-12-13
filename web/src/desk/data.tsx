import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, type Connections, type OpenInteraction, type Overview } from "../api.ts";

/* One shared store for the desk: the lead book overview, open agent approvals and connection status.
   Every page reads from here, so a change made anywhere (an approval, a kept promise) shows everywhere. */

type Book = Overview["book"];
export type Account = Book["accounts"][number];
export type Contact = Book["contacts"][number];
export type Commitment = Book["commitments"][number];
export type Outbox = Book["outbox"][number];
export type Capture = Book["captures"][number];
export type Ledger = Book["ledger"][number];

interface Ctx {
  d: Overview | null; approvals: OpenInteraction[]; conn: Connections | null;
  offline: string | null; agentUp: boolean; refresh: () => Promise<void>;
}
const DataCtx = createContext<Ctx>({ d: null, approvals: [], conn: null, offline: null, agentUp: true, refresh: async () => {} });
export const useData = () => useContext(DataCtx);

export function DataProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Overview | null>(null);
  const [approvals, setApprovals] = useState<OpenInteraction[]>([]);
  const [conn, setConn] = useState<Connections | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [agentUp, setAgentUp] = useState(true);
  const refresh = useCallback(async () => {
    try { setD(await api.overview()); setOffline(null); } catch (e) { setOffline(String((e as Error).message ?? e)); }
    try { setApprovals((await api.approvals()).open); setAgentUp(true); } catch { setAgentUp(false); }
  }, []);
  const refreshConn = useCallback(async () => { try { setConn(await api.connections()); } catch { /* shown as offline */ } }, []);
  useEffect(() => {
    void refresh(); void refreshConn();
    const a = setInterval(refresh, 10_000), b = setInterval(refreshConn, 60_000);
    const r = () => void refresh();
    addEventListener("fd:refresh", r);
    return () => { clearInterval(a); clearInterval(b); removeEventListener("fd:refresh", r); };
  }, [refresh, refreshConn]);
  const v = useMemo(() => ({ d, approvals, conn, offline, agentUp, refresh }), [d, approvals, conn, offline, agentUp, refresh]);
  return <DataCtx.Provider value={v}>{children}</DataCtx.Provider>;
}

/** Derived lookups every page needs. */
export function lookups(d: Overview) {
  const b = d.book;
  const acct = new Map(b.accounts.map((a) => [a.id, a]));
  const contact = new Map(b.contacts.map((c) => [c.id, c]));
  const accountOf = (id: string | null | undefined): Account | undefined => {
    if (!id) return undefined;
    if (acct.has(id)) return acct.get(id);
    if (contact.has(id)) return acct.get(contact.get(id)!.accountId);
    const cap = b.captures.find((c) => c.id === id); if (cap?.accountId) return acct.get(cap.accountId);
    const o = b.outbox.find((x) => x.id === id); if (o) return acct.get(o.accountId);
    const cm = b.commitments.find((x) => x.id === id); if (cm) return acct.get(cm.accountId);
    return undefined;
  };
  return { acct, contact, accountOf };
}

/* ------------------------------------------------------------------ routing (hash, so reload and Back work) */
export type Route =
  | { page: "home" } | { page: "inbox" } | { page: "companies" } | { page: "company"; id: string; tab?: string }
  | { page: "people" } | { page: "person"; id: string } | { page: "promises" } | { page: "reports" }
  | { page: "settings"; section: "integrations" | "audit" | "team" };
export function parseRoute(h = location.hash): Route {
  const p = h.replace(/^#\/?/, "").split("/");
  switch (p[0]) {
    case "inbox": return { page: "inbox" };
    case "companies": return p[1] ? { page: "company", id: p[1], tab: p[2] } : { page: "companies" };
    case "people": return p[1] ? { page: "person", id: p[1] } : { page: "people" };
    case "promises": return { page: "promises" };
    case "reports": return { page: "reports" };
    case "settings": return { page: "settings", section: (["integrations", "audit", "team"].includes(p[1] ?? "") ? p[1] : "integrations") as "integrations" };
    // Links from the previous desk keep working.
    case "account": return p[1] ? { page: "company", id: p[1] } : { page: "companies" };
    case "pipeline": case "contacts": return { page: "companies" };
    case "audit": return { page: "settings", section: "audit" };
    case "report": return { page: "reports" };
    default: return { page: "home" };
  }
}
export const href = (r: Route): string =>
  r.page === "company" ? `#/companies/${r.id}${r.tab ? `/${r.tab}` : ""}` : r.page === "person" ? `#/people/${r.id}` : r.page === "settings" ? `#/settings/${r.section}` : `#/${r.page}`;
export const go = (r: Route) => { location.hash = href(r); };
export function useRoute(): Route {
  const [r, setR] = useState<Route>(() => parseRoute());
  useEffect(() => { const h = () => setR(parseRoute()); addEventListener("hashchange", h); return () => removeEventListener("hashchange", h); }, []);
  return r;
}

/* ------------------------------------------------------------------ the agent panel is opened from anywhere */
export interface AgentAsk { rep: string; text: string; send?: boolean; context?: string }
export const askAgent = (a: AgentAsk) => dispatchEvent(new CustomEvent<AgentAsk>("fd:agent", { detail: a }));
