import { defineTool } from "eve/tools";
import { z } from "zod";
import { list } from "../lib/zod_lenient.ts";
import { load, log, nextId, tx } from "../lib/store.ts";
import { evaluateSend } from "../lib/policy.ts";
import { accountState } from "../lib/views.ts";
import { accountEvidence, verifyFacts } from "../lib/grounding.ts";
import { extractQuantities } from "../lib/quantity.ts";
import { actorOf } from "../lib/actor.ts";

export default defineTool({
  description:
    "Save a follow-up draft to the outbox and check it against the send policy. Returns blocks (reasons it cannot be sent) and " +
    "the people who must approve. Write the draft in the owner's voice (load their voice skill) and ground it in booth facts. " +
    "Never put a price in a first message. Show the draft to the rep after saving.",
  inputSchema: z.object({
    accountId: z.string(),
    contactId: z.string(),
    channel: z.enum(["email", "whatsapp"]),
    to: z.string().describe("Email address or E.164 mobile; must be a complete, validated one from the lead book"),
    subject: z.string().optional(),
    body: z.string(),
    attachments: list(z.string()).default([]),
    groundedFacts: list(z.string()).describe("Booth facts (from card/note) the draft relies on. Empty = generic = blocked."),
    replacesOutboxId: z.string().optional().describe("If revising an earlier draft"),
    fulfils: list(z.string()).default([]).describe("Ids of open promises this message keeps (e.g. the quote or catalogue it carries). Sending closes them with the message as evidence."),
  }),
  async execute(input, ctx) {
    const rep = actorOf(ctx);
    const now = new Date().toISOString();
    return tx((b) => {
      const st = accountState(b, input.accountId, input.contactId);
      // The model's claimed "booth facts" are checked against what was actually captured.
      const evidence = accountEvidence(b, input.accountId);
      const facts = verifyFacts(input.groundedFacts, evidence);
      const buyerNumbers = extractQuantities(evidence).map((q) => q.value);
      const pol = evaluateSend({ ...input, groundedFacts: facts.grounded, buyerNumbers }, st, now);
      if (input.replacesOutboxId) {
        const old = b.outbox.find((o) => o.id === input.replacesOutboxId);
        if (old && old.status === "draft") old.status = "rejected";
      }
      // Only open promises on this same account can be kept by this message.
      const fulfils = input.fulfils.filter((cid) => b.commitments.some((c) => c.id === cid && c.accountId === input.accountId && c.status === "open"));
      const id = nextId(b, "out");
      b.outbox.push({
        id, accountId: input.accountId, contactId: input.contactId, channel: input.channel, to: input.to, subject: input.subject,
        body: input.body, attachments: input.attachments, groundedFacts: facts.grounded, draftedFor: rep,
        status: pol.allowed ? "draft" : "blocked", blocks: pol.blocks, approvers: pol.approvers, approvals: [],
        idempotencyKey: `${input.accountId}-${input.contactId}-${id}`, createdAt: now, sessionId: ctx.session.id, approvalReasons: pol.reasons, fulfils,
      });
      log(b, rep, "draft", id, pol.allowed ? `needs approval from ${pol.approvers.join(" + ")}` : `blocked: ${pol.blocks.join(" | ")}`);
      const blockedBefore = b.outbox.filter((o) => o.accountId === input.accountId && o.status === "blocked").length;
      const next = pol.allowed ? `call send_followup with ${id} now: its approval card shows the approver this exact text, so don't ask "shall I send?" in chat` : blockedBefore >= 2
        ? "STOP redrafting: tell the user exactly which policy blocks remain and ask how to proceed"
        : "fix only what the blocks name, then redraft once; if still blocked, report to the user";
      return { next, outboxId: id, allowed: pol.allowed, blocks: pol.blocks, approvers: pol.approvers, why: pol.reasons, groundedFacts: facts.grounded, factsNotFoundInNotes: facts.ungrounded };
    });
  },
});
