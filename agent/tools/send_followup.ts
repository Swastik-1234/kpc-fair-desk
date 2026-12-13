import { defineTool } from "eve/tools";
import { z } from "zod";
import { load, log, tx } from "../lib/store.ts";
import { evaluateSend } from "../lib/policy.ts";
import { accountState } from "../lib/views.ts";
import { deliver } from "../lib/senders.ts";
import { repFromPrincipal, repName } from "../lib/team.ts";
import { keepPromises, recordSyncEvent, rejectDraft } from "../lib/lifecycle.ts";

// Every send needs a human approval. WHO may approve is enforced here in code:
// the account owner, plus the sales head for big / multi-rep / priced / export
// accounts. One approval per call: if a second approver is still needed, the
// call records the first approval and asks again.

function pendingApprovers(outboxId: string): { missing: string[]; item: ReturnType<typeof load>["outbox"][number] | undefined } {
  const item = load().outbox.find((o) => o.id === outboxId);
  if (!item) return { missing: [], item };
  const got = new Set(item.approvals.map((a) => a.by));
  return { missing: item.approvers.filter((a) => !got.has(a)), item };
}

export default defineTool({
  description:
    "Send an outbox draft after approval. Pauses for approval by the right person (owner; plus Neha when required). " +
    "If a second approval is still missing after one, call again. Never call for a draft whose policy check failed.",
  inputSchema: z.object({ outboxId: z.string() }),
  approval: {
    request: ({ toolInput }) => {
      const id = (toolInput as { outboxId?: string } | undefined)?.outboxId;
      if (!id) return { type: "denied", reason: "missing outboxId" };
      const b = load();
      const item = b.outbox.find((o) => o.id === id);
      if (!item) return { type: "denied", reason: `no draft ${id}` };
      if (item.status === "sent") return { type: "denied", reason: "already sent" };
      if (item.status === "rejected" || item.status === "expired") return { type: "denied", reason: `this draft was ${item.status}${item.rejections?.length ? ` (${item.rejections.at(-1)!.reason})` : ""}; write a new draft if a follow-up is still wanted` };
      // A draft written while the policy blocked it (e.g. before Neha settled a conflict) was written
      // for the old situation: it must be redrafted, never resent once the block clears.
      if (item.status === "blocked") return { type: "denied", reason: `this draft was blocked when written (${item.blocks.join(" | ")}); write a new draft with draft_followup for the situation now` };
      const pol = evaluateSend(item, accountState(b, item.accountId, item.contactId), new Date().toISOString());
      if (!pol.allowed) return { type: "denied", reason: `send policy: ${pol.blocks.join(" | ")}` };
      return "user-approval";
    },
    prompt: ({ input }) => {
      const { missing, item } = pendingApprovers(input.outboxId);
      if (!item) return `Send ${input.outboxId}?`;
      return `Send this ${item.channel} to ${item.to}? Approval needed from: ${missing.map(repName).join(" + ")}\n\n${item.subject ? `Subject: ${item.subject}\n` : ""}${item.body}`;
    },
    response: ({ request, response }) => {
      if (response.decision === "deny") {
        // Anyone on the team can stop a send; the "no" is recorded, so the draft can't come back unseen.
        const rep = repFromPrincipal(response.principal) ?? "unknown";
        const id = (request.toolInput as { outboxId: string }).outboxId;
        try { tx((b) => { const o = b.outbox.find((x) => x.id === id); if (o && o.status !== "rejected") rejectDraft(b, id, rep, "declined on the approval card"); }); } catch { /* already settled */ }
        return { status: "allowed" };
      }
      const rep = repFromPrincipal(response.principal);
      const { missing } = pendingApprovers((request.toolInput as { outboxId: string }).outboxId);
      if (rep && missing.includes(rep)) return { status: "allowed" };
      return { status: "rejected", reason: `${rep ? repName(rep) : "This user"} cannot approve this message. Waiting for: ${missing.map(repName).join(" + ")}` };
    },
  },
  async execute({ outboxId }, ctx) {
    const approver = repFromPrincipal(ctx.approval?.responder ?? null);
    if (!approver) throw new Error("No approver recorded; refusing to send.");
    const now = new Date().toISOString();
    const state = tx((b) => {
      const item = b.outbox.find((o) => o.id === outboxId)!;
      if (!item.approvals.some((a) => a.by === approver)) item.approvals.push({ by: approver, at: now });
      // Re-check policy at send time: the account may have changed since approval was requested.
      const pol = evaluateSend(item, accountState(b, item.accountId, item.contactId), now);
      const missing = item.approvers.filter((a) => !item.approvals.some((x) => x.by === a));
      log(b, approver, "approve", outboxId, missing.length ? `still waiting for ${missing.join(", ")}` : "all approvals in");
      return { item: structuredClone(item), pol, missing };
    });
    if (!state.pol.allowed) return { sent: false, reason: `blocked at send time: ${state.pol.blocks.join(" | ")}` };
    if (state.missing.length) return { sent: false, approvedBy: approver, stillNeeded: state.missing.map(repName), next: "call send_followup again for the remaining approval" };
    const result = await deliver(state.item);
    tx((b) => {
      const item = b.outbox.find((o) => o.id === outboxId)!;
      item.status = "sent"; item.sentAt = now;
      const acct = b.accounts.find((a) => a.id === item.accountId);
      if (acct) acct.lastSentAt = now;
      log(b, approver, "send", outboxId, result.detail);
      recordSyncEvent(b, { integration: "email", ok: true, detail: `${item.channel} to ${item.accountId}: ${result.detail}`, actor: approver });
      if (item.fulfils?.length) keepPromises(b, item.fulfils, item.accountId, `message ${outboxId} sent ${now.slice(0, 10)}`, approver);
    });
    return { sent: true, approvedBy: state.item.approvals.map((a) => repName(a.by)), ...result };
  },
});
