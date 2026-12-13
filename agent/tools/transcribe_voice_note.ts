import { posix } from "node:path";
import { defineTool } from "eve/tools";
import { z } from "zod";
import { bool } from "../lib/zod_lenient.ts";
import { load } from "../lib/store.ts";

const ATTACHMENTS = "/workspace/.eve/attachments/";

export default defineTool({
  description: "Transcribe a rep's voice note (Hindi, Hinglish, Gujarati, Tamil or English) with Sarvam speech-to-text (Gemini if Sarvam is unavailable). Pass the path from its `Attached file` label. Names and products already in the lead book are checked against the transcript.",
  inputSchema: z.object({ path: z.string(), translateToEnglish: bool().default(false) }),
  async execute({ path, translateToEnglish }, ctx) {
    const key = process.env.SARVAM_API_KEY;
    const file = posix.normalize(path);
    if (!file.startsWith(ATTACHMENTS)) throw new Error(`Only attachments under ${ATTACHMENTS} can be transcribed.`);
    const sandbox = await ctx.getSandbox();
    const audio = await sandbox.readBinaryFile({ path: file, signal: ctx.abortSignal });
    if (!audio) throw new Error("Voice note not found; ask the rep to send it again.");
    let data: { transcript?: string; language_code?: string | null } | null = null;
    let engine = "sarvam";
    let sarvamError: string | null = key ? null : "no SARVAM_API_KEY";
    if (key && process.env.STT_PROVIDER !== "gemini") {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(audio)]), posix.basename(file));
      form.append("model", process.env.SARVAM_STT_MODEL ?? "saaras:v3");
      if (translateToEnglish) form.append("mode", "translate");
      try {
        const res = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": key }, body: form, signal: ctx.abortSignal });
        if (res.ok) data = (await res.json()) as { transcript?: string; language_code?: string };
        else sarvamError = `Sarvam ${res.status}: ${(await res.text()).slice(0, 120)}`;
      } catch (e) { if (ctx.abortSignal?.aborted) throw e; sarvamError = String((e as Error).message); }
    }
    if (!data) {
      // Fallback: Gemini listens to the audio directly (free tier). Same rules as Sarvam's plain mode:
      // verbatim, original language and script, numbers as digits.
      if (!process.env.GEMINI_API_KEY) throw new Error(`Transcription failed (${sarvamError}). Ask the rep to type the note.`);
      const { generateText } = await import("ai");
      const { modelFor } = await import("../lib/models.ts");
      const ext = posix.extname(file).toLowerCase();
      const mediaType = ({ ".wav": "audio/wav", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".oga": "audio/ogg", ".webm": "audio/webm", ".aac": "audio/aac" } as Record<string, string>)[ext] ?? "audio/wav";
      const { text } = await generateText({
        model: await modelFor("gemini", process.env.STT_GEMINI_MODEL ?? "gemini-flash-latest"),
        temperature: 0,
        maxRetries: 3,
        abortSignal: ctx.abortSignal,
        system: "You transcribe short voice notes recorded by Indian sales reps at a trade fair. Write exactly what was said, in the language and script it was spoken (Hinglish in Latin script as spoken, Hindi in Devanagari, Gujarati in Gujarati script, Tamil in Tamil script). Write numbers as digits (2000, 15th). Do not translate, summarise, correct or add anything. If a word is unclear, write [unclear]. Output only the transcript." + (translateToEnglish ? " Then, on a new line starting with 'English:', give a faithful English translation." : ""),
        messages: [{ role: "user", content: [{ type: "text", text: "Transcribe this voice note." }, { type: "file", data: new Uint8Array(audio), mediaType }] }],
      });
      data = { transcript: text, language_code: null };
      engine = "gemini (Sarvam unavailable)";
    }
    const transcript = (data.transcript ?? "").trim();
    // Cross-check: which known names/companies appear in what was said?
    const b = load();
    const known = [...b.contacts.map((c) => c.name), ...b.accounts.map((a) => a.name)].filter((x): x is string => !!x);
    const mentioned = known.filter((n) => transcript.toLowerCase().includes(n.toLowerCase().split(" ")[0]!));
    return { transcript, language: data.language_code ?? null, engine, mentionsKnown: mentioned };
  },
});
