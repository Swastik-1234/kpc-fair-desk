import { posix, resolve, join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { defineTool } from "eve/tools";
import { z } from "zod";
import { readCardConsensus } from "../lib/vision.ts";
import { stageCapture } from "../lib/ingest.ts";
import { load, tx } from "../lib/store.ts";
import { actorOf } from "../lib/actor.ts";

const ATTACHMENTS = "/workspace/.eve/attachments/";

export default defineTool({
  description:
    "Read ONE business-card photo in isolation and stage it as a capture. Pass the path from its `Attached file` label. " +
    "Call once per photo, never batch. Returns validated fields (phones classified mobile/landline, GSTIN checksum, email checks), " +
    "masked partials for hidden digits, and warnings. The sender becomes the owner candidate. Follow with record_capture.",
  inputSchema: z.object({
    path: z.string().describe(`Attachment path under ${ATTACHMENTS}`),
    capturedAt: z.string().optional().describe("ISO time the card was collected, if the rep said (e.g. 'this is from day 2 afternoon'); defaults to now"),
  }),
  async execute({ path, capturedAt }, ctx) {
    const rep = actorOf(ctx);
    const file = posix.normalize(path);
    if (!file.startsWith(ATTACHMENTS)) throw new Error(`Only attachments under ${ATTACHMENTS} can be read.`);
    // Re-reading a photo already staged (and not yet recorded) returns that same capture: a second
    // read would create a duplicate capture and give a stalled turn something to loop on.
    const already = load().captures.find((c) => c.attachmentPath === file && c.capturedBy === rep && !c.accountId);
    if (already) return { next: `this photo is already read as ${already.id}: call record_capture for ${already.id} now with the rep's note (note "" if none). Do not read it again.`, captureId: already.id, alreadyRead: true };
    const sandbox = await ctx.getSandbox();
    const bytes = await sandbox.readBinaryFile({ path: file, signal: ctx.abortSignal });
    if (!bytes) throw new Error(`Attachment not found: ${file}. Ask the rep to send the photo again.`);
    const mediaType = /\.png$/i.test(file) ? "image/png" : /\.webp$/i.test(file) ? "image/webp" : "image/jpeg";
    const backend = process.env.CARD_READER === "local" ? "local" as const : "model" as const;
    const { read, disagreements } = await readCardConsensus(bytes, mediaType, { backend, signal: ctx.abortSignal });
    const staged = tx((b) => stageCapture(b, read, disagreements, { capturedBy: rep, capturedAt: capturedAt ?? new Date().toISOString(), attachmentPath: file }));
    // Keep the evidence photo with the record (the sandbox copy is not visible to the dashboard).
    const dir = resolve(process.env.EXPO_PHOTOS_DIR ?? "data/runtime/cards");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${staged.captureId}${mediaType === "image/png" ? ".png" : ".jpg"}`), bytes);
    return { next: `call record_capture for ${staged.captureId} now, even if the rep sent no note (note ""); only after that, ask about anything listed in needsFromRep`, ...staged,
      card: { name: read.name, nameNative: read.nameNative, title: read.title, company: read.company, city: read.city, website: read.website, cardCount: read.cardCount, disagreements }, reader: backend, scripts: read.scripts, nativeText: read.nativeText, handwriting: read.handwriting, unreadable: read.unreadable };
  },
});
