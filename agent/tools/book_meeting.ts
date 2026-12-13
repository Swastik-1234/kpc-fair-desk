import { defineTool } from "eve/tools";
import { z } from "zod";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { load, log, tx } from "../lib/store.ts";
import { SALES_HEAD_ID } from "../lib/policy.ts";
import { bridge, bridgeConfigured, fmtIn, ics } from "../lib/google_bridge.ts";
import { keepByMeeting, keepPromises, recordSyncEvent } from "../lib/lifecycle.ts";
import { repFromPrincipal, repName } from "../lib/team.ts";
import { bool, numOrNull, strOrNull } from "../lib/zod_lenient.ts";

// A calendar invite to a buyer is an outbound message, so it gets the same care as
// an email: nothing goes out until the account's owner (or the sales head) approves,
// never to a do-not-contact person, never while two reps still disagree who leads.
// Booking only on our own calendar (inviteBuyer: false) still needs the owner's OK,
// because it commits the owner's time.

const Input = z.object({
  accountId: z.string(),
  contactId: strOrNull().describe("Who to invite (needed when inviteBuyer is true)"),
  kind: z.enum(["call", "visit", "meeting"]),
  start: z.string().describe("ISO start time, from find_slots"),
  durationMin: numOrNull().describe("Minutes (default: call 30, visit 120)"),
  title: strOrNull(),
  agenda: strOrNull().describe("Two or three lines: what we will cover. No prices."),
  inviteBuyer: bool().describe("Send the buyer a calendar invite (email). Default false: book on our calendar only."),
  commitmentId: strOrNull().describe("The promise this fulfils (e.g. 'call Tue', 'plant visit in Nov'), so it gets a firm date"),
});
type In = z.infer<typeof Input>;

function check(input: In): { ok: true; who: string[]; to: string | null; title: string; end: string } | { ok: false; reason: string } {
  const b = load();
  const a = b.accounts.find((x) => x.id === input.accountId);
  if (!a) return { ok: false, reason: `no account ${input.accountId}` };
  if (Number.isNaN(Date.parse(input.start))) return { ok: false, reason: "start is not a date-time; use a slot from find_slots" };
  if (Date.parse(input.start) < Date.now()) return { ok: false, reason: "start is in the past" };
  if (a.openConflict) return { ok: false, reason: "two reps still claim this buyer: Neha must settle who leads first (resolve_conflict)" };
  if (a.category === "competitor" || a.category === "supplier") return { ok: false, reason: `this is a ${a.category}, not a sales lead` };
  const c = input.contactId ? b.contacts.find((x) => x.id === input.contactId) : null;
  if (input.inviteBuyer) {
    if (!c) return { ok: false, reason: "inviteBuyer needs contactId" };
    if (c.doNotContact) return { ok: false, reason: "this person asked not to be contacted" };
    if (!c.emails[0]) return { ok: false, reason: "no email for an invite: book on our calendar only and let the owner call" };
  }
  const who = [a.ownerId ?? SALES_HEAD_ID, SALES_HEAD_ID].filter((v, i, arr) => arr.indexOf(v) === i);
  const dur = input.durationMin ?? (input.kind === "visit" ? 120 : 30);
  const end = new Date(Date.parse(input.start) + Math.max(15, Math.min(480, dur)) * 60_000).toISOString();
  const title = input.title ?? `${input.kind === "visit" ? "Plant visit" : input.kind === "call" ? "Call" : "Meeting"}: ${c?.name ?? a.name ?? "buyer"} (${a.name ?? ""}) · KPC`;
  return { ok: true, who, to: input.inviteBuyer ? c!.emails[0]! : null, title, end };
}

export default defineTool({
  description:
    "Book a call, plant visit or meeting on the team's Google Calendar, optionally inviting the buyer. Use find_slots first. " +
    "Pauses for approval by the account owner (or Neha). Links it to the promise it fulfils so the promise gets a firm date.",
  inputSchema: Input,
  approval: {
    request: ({ toolInput }) => {
      const r = check(Input.parse(toolInput));
      return r.ok ? "user-approval" : { type: "denied", reason: r.reason };
    },
    prompt: ({ input }) => {
      const r = check(input);
      if (!r.ok) return `Book this? (${r.reason})`;
      return `${r.to ? `Send a calendar invite to ${r.to}` : "Add to our calendar (no invite to the buyer)"}?\n\n${r.title}\n${fmtIn(input.start, "Asia/Kolkata")} IST → ${fmtIn(r.end, "Asia/Kolkata")}\n${input.agenda ?? ""}\n\nApproval: ${r.who.map(repName).join(" or ")}`;
    },
    response: ({ request, response }) => {
      if (response.decision === "deny") return { status: "allowed" };
      const rep = repFromPrincipal(response.principal);
      const r = check(Input.parse(request.toolInput));
      if (!r.ok) return { status: "rejected", reason: r.reason };
      if (rep && r.who.includes(rep)) return { status: "allowed" };
      return { status: "rejected", reason: `${rep ? repName(rep) : "This user"} cannot approve this booking. Ask ${r.who.map(repName).join(" or ")}.` };
    },
  },
  async execute(input, ctx) {
    const approver = repFromPrincipal(ctx.approval?.responder ?? null);
    if (!approver) throw new Error("No approver recorded; refusing to book.");
    const r = check(input);
    if (!r.ok) return { booked: false, reason: `blocked at booking time: ${r.reason}` };
    const key = createHash("sha256").update(`${input.accountId}|${input.start}|${input.kind}`).digest("hex").slice(0, 24);
    const description = `${input.agenda ?? ""}\n\nBooked by the Fair Desk agent, approved by ${repName(approver)}.`.trim();
    const dryrun = (process.env.EXPO_SEND_MODE ?? "dryrun") !== "live";
    let result: Record<string, unknown>;
    // Our own calendar is internal, so the event always goes there when Google is connected.
    // Only the buyer's invite is outbound: in dry-run it is withheld (and written as an .ics for review).
    const invite = Boolean(r.to) && !dryrun;
    if (bridgeConfigured()) {
      const res = await bridge<{ eventId?: string; dayLink?: string; deduped?: boolean }>("createEvent", {
        idempotencyKey: key, title: r.title, start: input.start, end: r.end,
        description: description + (r.to && !invite ? `\n\nBuyer invite to ${r.to} withheld (dry-run mode).` : ""),
        guests: invite ? [r.to] : [], sendInvites: invite,
      });
      if (!res.ok) { tx((b) => recordSyncEvent(b, { integration: "calendar", ok: false, detail: `createEvent failed: ${res.error}`, actor: approver })); return { booked: false, error: res.error }; }
      result = { where: "google-calendar", eventId: res.eventId, link: res.dayLink, deduped: res.deduped, invited: invite ? r.to : null, ...(r.to && !invite ? { note: "on our calendar; the buyer invite was withheld (dry-run)" } : {}) };
    } else {
      result = { where: "ics-file", invited: null, note: "no Google bridge: add the .ics to a calendar" };
    }
    if (!bridgeConfigured() || (r.to && !invite)) {
      const dir = resolve(process.env.EXPO_EXPORT_DIR ?? "data/runtime/exports");
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `meeting-${key}.ics`);
      writeFileSync(file, ics({ uid: `${key}@expo-aftermath`, title: r.title, start: input.start, end: r.end, description, attendees: r.to ? [r.to] : [] }));
      result.icsFile = file;
    }
    const kept = tx((b) => {
      // The booking is the evidence for the promise it satisfies: the named one, else the earliest open call/visit.
      const evidence = `${input.kind} booked for ${fmtIn(input.start, "Asia/Kolkata")} IST${result.eventId ? ` (calendar ${String(result.eventId).slice(0, 12)})` : ""}`;
      const named = input.commitmentId ? keepPromises(b, [input.commitmentId], input.accountId, evidence, approver)[0] : null;
      const keptOne = named ?? keepByMeeting(b, input.accountId, input.kind === "visit" ? "visit" : "call", evidence, approver);
      recordSyncEvent(b, { integration: "calendar", ok: true, detail: `${r.title} @ ${input.start} → ${String(result.where)}${result.deduped ? " (already there)" : ""}`, actor: approver });
      const a = b.accounts.find((x) => x.id === input.accountId);
      if (a && result.invited) a.lastSentAt = new Date().toISOString();
      log(b, approver, "book_meeting", input.accountId, `${r.title} @ ${input.start}${result.invited ? ` · invite to ${r.to}` : r.to ? " · invite withheld (dry-run)" : ""} · ${String(result.where)}`);
      return keptOne ? { id: keptOne.id, what: keptOne.what } : null;
    });
    return { booked: true, promiseKept: kept, title: r.title, startIst: fmtIn(input.start, "Asia/Kolkata"), approvedBy: repName(approver), ...result };
  },
});
