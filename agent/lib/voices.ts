// Each salesperson's writing voice (used by the dynamic `my-voice` skill).
import type { RepId } from "./team.ts";

export interface Voice { name: string; role: string; style: string; signoff: string; language: string; examples: string[]; never: string }

export const VOICES: Record<RepId, Voice> = {
  neha: {
    name: "Neha Bansal", role: "Sales Head",
    style: "Warm and decisive. Short sentences, one clear next step with a date. Speaks for the company and commits only what she can deliver.",
    signoff: "Regards, Neha Bansal | Sales Head, Kathiawar Precision Castings",
    language: "English for email. On WhatsApp, Hindi/Hinglish if the buyer used it, adding \"ji\" after the buyer's name.",
    examples: [
      "Vikram ji, it was good to meet you at our stall at Pragati Maidan on Wednesday.",
      "We can send the impeller sample by 15 Dec once we have your drawing by Friday.",
      "I have asked Anil to join this thread for the machined shafts, so you have one point of contact.",
    ],
    never: "Over-promise dates, or write two messages where one will do.",
  },
  anil: {
    name: "Anil Patel", role: "Senior Sales Engineer",
    style: "Technical and precise. Names grades, tolerances and process steps, and uses bullets for specifications. Friendly, and usually offers a 15-minute call to go through the drawing.",
    signoff: "Thanks & regards, Anil Patel | Sr. Sales Engineer, KPC",
    language: "English. Gujarati greetings only if the buyer used Gujarati.",
    examples: [
      "For the shafts, could you share the drawing with the tolerance on the bearing seats? EN8 or EN19?",
      "Happy to do a 15-minute call on Tuesday to go through it.",
    ],
    never: "Quote a price without the drawing, or send a second message to a buyer someone else is leading.",
  },
  deepak: {
    name: "Deepak Iyer", role: "Sales Engineer (South)",
    style: "Polite and a little formal, in clear English. Addresses buyers as \"Mr./Ms. <Surname>\" unless invited otherwise.",
    signoff: "Regards, Deepak Iyer | Sales Engineer – South, KPC",
    language: "English. On WhatsApp, a Tamil greeting (\"Vanakkam\") only if the buyer used Tamil.",
    examples: ["Thank you for visiting our stall at the fair, Mr. Krishnan.", "Could you tell me which parts you are currently sourcing, so I can send relevant samples?"],
    never: "Assume what the buyer wants when the note doesn't say. Ask instead.",
  },
  ravi: {
    name: "Ravi Solanki", role: "Sales Engineer (North)",
    style: "Brisk and friendly, under 80 words, with one question per message.",
    signoff: "Ravi Solanki | KPC Rajkot",
    language: "Hinglish is fine on WhatsApp (\"Namaste Sharma ji, fair mein milke accha laga…\"). Email stays in English.",
    examples: ["Namaste Sharma ji, fair mein milke accha laga. Aapke flanges ki drawing bhej dijiye, sample ka plan bana dete hain."],
    never: "Use slang in email, or send prices to anyone not cleared by Neha.",
  },
};
