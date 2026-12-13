// Outbound delivery. Three modes, chosen by EXPO_SEND_MODE:
//  dryrun (default): write the message to data/runtime/sent/ — the demo and evals.
//  gmail: send via the Gmail API (gmail.send scope only) with an OAuth refresh token.
// WhatsApp never goes through an API here: we hand the rep a wa.me link with the
// text prefilled, so the buyer gets a 1:1 message from the person they met.
// (Business API = Meta-approved templates + opt-in; documented as the upgrade.)

import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import type { OutboxItem } from "./store.ts";

export interface SendResult { status: "sent" | "handed_to_rep"; detail: string; link?: string }

function outDir(): string {
  const d = resolve(process.env.EXPO_SENT_DIR ?? "data/runtime/sent");
  mkdirSync(d, { recursive: true });
  return d;
}

async function gmailAccessToken(): Promise<string> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      refresh_token: process.env.GMAIL_REFRESH_TOKEN ?? "", grant_type: "refresh_token",
    }),
  });
  if (!r.ok) throw new Error(`Gmail token refresh failed: ${r.status}`);
  return ((await r.json()) as { access_token: string }).access_token;
}

function mime(o: OutboxItem, from: string): string {
  const subject = `=?UTF-8?B?${Buffer.from(o.subject ?? "").toString("base64")}?=`;
  const lines = [`From: ${from}`, `To: ${o.to}`, `Subject: ${subject}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", `X-Expo-Idempotency: ${o.idempotencyKey}`, "", o.body];
  return Buffer.from(lines.join("\r\n")).toString("base64url");
}

export async function deliver(o: OutboxItem): Promise<SendResult> {
  const file = join(outDir(), `${o.idempotencyKey}.json`);
  if (existsSync(file)) return { status: "sent", detail: `already delivered (idempotency key ${o.idempotencyKey})` };

  if (o.channel === "whatsapp") {
    const digits = o.to.replace(/\D/g, "");
    const link = `https://wa.me/${digits}?text=${encodeURIComponent(o.body)}`;
    writeFileSync(file, JSON.stringify({ ...o, link, at: new Date().toISOString() }, null, 2));
    return { status: "handed_to_rep", detail: "WhatsApp link prepared for the rep to send from their own phone", link };
  }

  if ((process.env.EXPO_SEND_MODE ?? "dryrun") === "gmail") {
    const token = await gmailAccessToken();
    const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ raw: mime(o, process.env.GMAIL_FROM ?? "me") }),
    });
    if (!r.ok) throw new Error(`Gmail send failed: ${r.status} ${await r.text()}`);
    const { id } = (await r.json()) as { id: string };
    writeFileSync(file, JSON.stringify({ ...o, gmailId: id, at: new Date().toISOString() }, null, 2));
    return { status: "sent", detail: `sent via Gmail (message ${id})` };
  }

  writeFileSync(file, JSON.stringify({ ...o, at: new Date().toISOString() }, null, 2));
  return { status: "sent", detail: `dry-run: written to ${file}` };
}
