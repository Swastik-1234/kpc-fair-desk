// Talk to the running agent as a salesperson (demo + manual testing).
//   node scripts/chat.ts --as deepak [--file card.jpg] "v. interested!!"
//   node scripts/chat.ts --as deepak --session <id> "his number is 94430 43988"
//   node scripts/chat.ts --as neha --session <id> --approve <interactionId>   (or --deny)
// Prints the agent's reply, the tools it called, and any approval/question waiting.

import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { Client } from "eve/client";

const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const flags = new Set(["--as", "--session", "--file", "--approve", "--deny", "--url"]);
const text = argv.filter((a, i) => !a.startsWith("--") && !flags.has(argv[i - 1] ?? "")).join(" ");
const rep = opt("as") ?? "neha";

const client = new Client({
  baseUrl: opt("url") ?? process.env.EXPO_AGENT_URL ?? "http://127.0.0.1:2000",
  headers: { "x-expo-rep": rep, "x-expo-token": process.env.EXPO_DEMO_TOKEN ?? "dev" },
});

const file = opt("file");
const mediaOf = (f: string) => ({ wav: "audio/wav", mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", png: "image/png", webp: "image/webp" } as Record<string, string>)[f.split(".").pop()!.toLowerCase()] ?? "image/jpeg";
const message = file
  ? [{ type: "text" as const, text: text || "(card photo)" }, { type: "file" as const, mediaType: mediaOf(file), filename: basename(file), data: `data:${mediaOf(file)};base64,${readFileSync(file).toString("base64")}` }]
  : text;

let session;
let delivery;
const sid = opt("session");
if (sid) {
  session = client.sessions.attach(sid);
  const answer = opt("approve") ?? opt("deny");
  delivery = answer
    ? await session.respond([{ interactionId: answer, optionId: opt("approve") ? "approve" : "deny" }])
    : await session.send(message);
} else {
  ({ session, delivery } = await client.sessions.create({ message }));
}
const result = await delivery.result();

// Summarise what happened in this session's stream.
const calls: string[] = [];
const open = new Map<string, string>();
// A fresh handle: the sending handle's stream cursor is already past this turn's events.
for await (const ev of client.sessions.attach(session.id).stream({ follow: false })) {
  const e = ev as unknown as { type: string; data?: Record<string, unknown> };
  if (e.type === "call.requested") calls.push(String((e.data?.capability as { name?: string } | undefined)?.name ?? "?"));
  if (e.type === "interaction.opened") open.set(String(e.data?.interactionId), JSON.stringify(e.data?.request ?? e.data).slice(0, 400));
  if (e.type === "interaction.settled") open.delete(String(e.data?.interactionId));
}
console.log(`session ${session.id}  (as ${rep})`);
console.log(`status: ${(result as { status?: string }).status ?? "?"}`);
console.log(`tools called so far: ${calls.join(" → ") || "none"}`);
console.log(`\nAgent:\n${(result as { reply?: string }).reply ?? "(no reply text)"}`);
for (const [id, req] of open) console.log(`\nWAITING ${id}: ${req}`);
