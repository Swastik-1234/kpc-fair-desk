// Backstop for a turn that ends half-way: a card was read (read_card staged it) but never
// recorded (record_capture), so it would sit outside the lead book with no owner and no
// promises. Free models sometimes stop right after a tool result. This hook checks the
// ledger when a turn settles and, at most twice per session, starts one more turn asking
// the agent to finish. eve drops the continuation if a person writes first.
import { defineState } from "eve/context";
import { defineHook } from "eve/hooks";
import { load } from "../lib/store.ts";
import { repFromPrincipal } from "../lib/team.ts";

const nudges = defineState("finish-capture.nudges", () => 0);

export function unrecordedCaptures(ledger: { actor: string; action: string; subject: string }[], rep: string): string[] {
  const staged = ledger.filter((l) => l.action === "stage_capture" && l.actor === rep).map((l) => l.subject);
  const done = new Set(ledger.filter((l) => l.action === "commit_capture").map((l) => l.subject));
  return [...new Set(staged)].filter((id) => !done.has(id));
}

export default defineHook({
  events: {
    async "turn.settled"(event, ctx) {
      if (event.data.outcome !== "completed") return;
      const rep = repFromPrincipal(ctx.session.auth.current ?? null);
      if (!rep) return;
      const pending = unrecordedCaptures(load().ledger, rep);
      if (!pending.length || nudges.get() >= 2) return;
      nudges.update((n) => n + 1);
      ctx.continue(
        `Check by the system, not the rep: ${pending.join(", ")} ${pending.length === 1 ? "was" : "were"} read but never recorded. ` +
          `Call record_capture for ${pending.length === 1 ? "it" : "each"} now with the rep's note from this chat (note "" if they sent none), then report the result to the rep in one or two lines.`,
      );
    },
  },
});
