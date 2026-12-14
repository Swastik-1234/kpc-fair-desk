import type { Book } from "../../agent/lib/store.ts";
import type { postFairReport, TopLead } from "../../agent/lib/report.ts";

export type Report = ReturnType<typeof postFairReport>;
export interface Overview {
  fair: { name: string; start: string; end: string; windowDays: number; stallInr: number; dayOfWindow: number };
  now: string;
  team: Record<string, { name: string; role: string }>;
  report: Report;
  top: TopLead[];
  digest: { dueSoon: string[]; overdue: string[]; goingCold: string[]; conflicts: string[]; awaitingApproval: string[]; openQuestions: string[] };
  trust: {
    invariants: { phone: string[]; merge: string[]; send: string[] };
    merges: { at: string; by: string; detail: string }[];
    proposals: Book["proposals"];
    checks: { total: number; violations: number; latest: Book["ledger"] };
    sendsWithoutApproval: number; sent: number;
  };
  book: Book;
  stages: Record<string, { stage: LeadStage; because: string }>;
  promiseStates: Record<string, PromiseState>;
  draftExpiry: Record<string, string>;
  promiseDupes: Record<string, string>;
}
export type LeadStage = "new" | "attempting" | "connected" | "qualified" | "disqualified";
export type PromiseState = "overdue" | "today" | "upcoming" | "undated" | "snoozed" | "kept" | "waived" | "cancelled";
export const STAGES: { id: LeadStage; label: string }[] = [
  { id: "new", label: "New" }, { id: "attempting", label: "Attempting" }, { id: "connected", label: "Connected" }, { id: "qualified", label: "Meeting booked" }, { id: "disqualified", label: "Not a lead" },
];
export type DeskAction = { rep: string; kind: "reject" | "edit" | "keep" | "waive" | "snooze" | "reopen"; id: string; text?: string; subject?: string; until?: string; sessionId?: string; interactionId?: string };
export interface OpenInteraction { interactionId: string; sessionId: string; tool: string; kind: string; prompt: string; input: unknown; options: { id: string; label: string }[] }
export interface SyncRecord { at: string; by: string; leads: number; promises: number; sheetUrl: string | null; ok: boolean; error?: string }
export interface Connections {
  telegram: { configured: boolean; bot?: string | null; live?: boolean; pending?: number; error?: string | null; team?: number; linked: string[]; unlinked: string[] };
  google: { configured: boolean; lastSync: SyncRecord | null; pending: number };
  calendar: { configured: boolean; next: { at: string; accountId: string; account: string | null; onCalendar: boolean } | null; upcoming: number };
}
export type LiveEvent = { type: "session"; sessionId: string } | { type: "step"; tool: string; callId: string } | { type: "stepDone"; callId: string; outcome?: string; tool?: string; output?: unknown } | { type: "done" };
export interface ChatResult { sessionId: string; status?: string; reply: string | null; error: string | null; tools: string[]; open: OpenInteraction[] }

async function j<T>(r: Response): Promise<T> { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText); return r.json() as Promise<T>; }
export const api = {
  overview: () => fetch("/api/overview").then((r) => j<Overview>(r)),
  approvals: () => fetch("/api/approvals").then((r) => j<{ open: OpenInteraction[] }>(r)),
  chat: (b: { rep: string; sessionId?: string; text?: string; image?: string }) => fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => j<ChatResult>(r)),
  respond: (b: { rep: string; sessionId: string; interactionId: string; optionId?: string; text?: string }) => fetch("/api/respond", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => j<ChatResult>(r)),
  photo: (captureId: string) => `/api/photo/${captureId}`,
  /** Same as chat, but reports each real tool step as the agent takes it. */
  chatLive: async (b: { rep: string; sessionId?: string; text?: string; image?: string }, onEvent: (e: LiveEvent) => void): Promise<ChatResult> => {
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json", accept: "application/x-ndjson" }, body: JSON.stringify(b) });
    if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText);
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ""; let final: ChatResult | null = null;
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buf += dec.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line) continue;
        const e = JSON.parse(line) as LiveEvent;
        if (e.type === "done") final = e as unknown as ChatResult; else onEvent(e);
      }
      if (done) break;
    }
    if (!final) throw new Error("The agent stopped before answering");
    return final;
  },
  connections: () => fetch("/api/connections").then((r) => j<Connections>(r)),
  action: (a: DeskAction) => fetch("/api/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(a) }).then((r) => j<{ ok: boolean; result: unknown }>(r)),
  syncSheet: () => fetch("/api/sync-sheet", { method: "POST" }).then((r) => j<SyncRecord>(r)),
};
