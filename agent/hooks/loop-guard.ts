import { defineHook } from "eve/hooks";
import { calls } from "eve/events";

// Some models retry an identical failing tool call forever (we saw 22 in a row).
// After 3 consecutive failures of the same tool in one turn, stop the turn and
// leave a clear note; the rep can rephrase. Cheap, and protects free-tier quota.
const LIMIT = 3;

// Also: the same drafting/sending tool called 4 times in a row in one turn (each "succeeding"
// with a policy block) is a loop too. read_card/record_capture are exempt: 5 photos = 5 calls.
const REPEAT_LIMIT = 4;
const REPEAT_WATCH = new Set(["draft_followup", "send_followup", "resolve_conflict", "update_contact"]);

export default defineHook({
  events: {
    async "call.settled"(event, ctx) {
      const turnId = ctx.turn?.id;
      const inTurn = calls(ctx.view).filter((c) => c.turnId === turnId && (c.state === "completed" || c.state === "failed"));
      const tail = inTurn.slice(-REPEAT_LIMIT);
      if (tail.length === REPEAT_LIMIT && REPEAT_WATCH.has(tail[0]!.name) && tail.every((c) => c.name === tail[0]!.name)) {
        const { tx, log } = await import("../lib/store.ts");
        tx((b) => log(b, "loop-guard", "turn_stopped", tail[0]!.name, `${REPEAT_LIMIT} consecutive ${tail[0]!.name} calls`));
        ctx.cancel(`${tail[0]!.name} was called ${REPEAT_LIMIT} times in a row; stopping so a person can look at the blocks.`);
        return;
      }
      if (event.data.outcome !== "failed") return;
      const mine = calls(ctx.view).filter((c) => c.turnId === turnId && (c.state === "completed" || c.state === "failed"));
      const last = mine.slice(-LIMIT);
      if (last.length === LIMIT && last.every((c) => c.state === "failed" && c.name === last[0]!.name)) {
        const { tx, log } = await import("../lib/store.ts");
        tx((b) => log(b, "loop-guard", "turn_stopped", last[0]!.name, `${LIMIT} consecutive failed calls`));
        ctx.cancel(`${last[0]!.name} failed ${LIMIT} times in a row; stopping instead of retrying.`);
      }
    },
  },
});
