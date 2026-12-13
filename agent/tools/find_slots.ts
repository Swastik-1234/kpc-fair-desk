import { defineTool } from "eve/tools";
import { z } from "zod";
import { bridge, bridgeConfigured, fmtIn, localSlots, type Slot } from "../lib/google_bridge.ts";
import { numOrNull, strOrNull } from "../lib/zod_lenient.ts";

export default defineTool({
  description:
    "Find free slots for a call or plant visit on the team calendar (IST working hours, Mon–Sat, no lunch hour). " +
    "Give buyerTimeZone (IANA, e.g. Europe/Lisbon) for export buyers: each slot is also shown in their local time, so you can offer times that suit them. " +
    "Read-only: books nothing.",
  inputSchema: z.object({
    durationMin: numOrNull().describe("Length in minutes (call 30, plant visit 120)"),
    days: numOrNull().describe("How many days ahead to look (default 5)"),
    from: strOrNull().describe("Start looking from this ISO date-time (default now)"),
    buyerTimeZone: strOrNull().describe("IANA time zone of the buyer, if not in India"),
  }),
  async execute({ durationMin, days, from, buyerTimeZone }) {
    const dur = Math.max(15, Math.min(240, durationMin ?? 30));
    const span = Math.max(1, Math.min(21, days ?? 5));
    const start = from && !Number.isNaN(Date.parse(from)) ? new Date(from).toISOString() : new Date().toISOString();
    let slots: Slot[]; let checked: boolean;
    let tz: string | null = null;
    if (buyerTimeZone) { try { fmtIn(start, buyerTimeZone); tz = buyerTimeZone; } catch { tz = null; } }
    // For a buyer abroad, fetch more candidates and keep only those inside THEIR working day
    // (09:00-18:00 local): 10:00 IST is 04:30 in Lisbon.
    const want = tz ? 20 : 6;
    if (bridgeConfigured()) {
      const r = await bridge<{ slots?: Slot[] }>("freeSlots", { from: start, days: tz ? Math.max(span, 7) : span, durationMin: dur, max: want });
      if (!r.ok) return { error: r.error };
      slots = r.slots ?? []; checked = true;
    } else { slots = localSlots(start, tz ? Math.max(span, 7) : span, dur, want); checked = false; }
    if (tz) {
      const localHour = (iso: string) => { const [h, m] = new Date(iso).toLocaleTimeString("en-GB", { timeZone: tz!, hour: "2-digit", minute: "2-digit", hour12: false }).split(":").map(Number); return h! + m! / 60; };
      slots = slots.filter((x) => localHour(x.start) >= 9 && localHour(x.end) <= 18).slice(0, 6);
    }
    return {
      checkedAgainstCalendar: checked,
      ...(checked ? {} : { note: "No calendar connected: these are working-hours slots, not checked for clashes. Say so to the rep." }),
      slots: slots.map((s) => ({ start: s.start, end: s.end, ist: fmtIn(s.start, "Asia/Kolkata"), ...(tz ? { buyerLocal: `${fmtIn(s.start, tz)} (${tz})` } : {}) })),
    };
  },
});
