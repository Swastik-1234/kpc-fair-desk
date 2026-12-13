// The brief's seven sample cards, exactly as given (all fictional). Used by the
// unit tests (no model), the case print sheet, and as gold for the agent evals.
//
// Brief, "What came back from the fair":
//  1 Vikram Desai, Purchase Manager, Sahyadri Pumps Pvt Ltd, Kolhapur. Mobile and email clear. (Neha)
//    "Needs impeller castings, approx 2,000/month. Wants sample + quote by 15th. HOT."
//  2 Same Vikram Desai card, second photo (Anil)  "Pump guy. Promised quote for machined shafts. Call Tue."
//  3 R. Krishnan, Director, Krishnan Engg Works. Partly in Tamil; phone half-covered by a thumb. (Deepak) "v. interested!!"
//  4 "Precitech Solutions", no person's name, only a landline and website. (Anil) (no note)
//  5 Sofia Mendes, Sourcing, a European tractor parts importer. Email only. (Neha)
//    "Export lead. Wants ISO cert + capacity details. Visiting India in Nov?"
//  6 Manoj Tiwari, Proprietor, Tiwari Steel Traders (Ravi) "Wants to SELL us raw material. Not a lead."
//  7 Ajay Mehta, Sales Executive, a competitor's distributor (Ravi) "Asked a lot of questions about our pricing. Suspicious?"
// Fair: Pragati Maidan, three days, Tue 1 – Thu 3 Dec 2026 (IST). Reviewed on Monday 7 Dec.

import type { CardRead } from "../../agent/lib/card_schema.ts";
import type { NoteSignals } from "../../agent/lib/ingest.ts";

const base = (x: Partial<CardRead>): CardRead => ({
  cardCount: 1, name: null, nameNative: null, title: null, company: null, phones: [], emails: [], website: null, gstin: null,
  address: null, city: null, country: null, scripts: ["latin"], nativeText: null, handwriting: null, unreadable: [], ...x,
});

export const T_NEHA_VIKRAM = "2026-12-02T06:15:00Z";   // Wed 2 Dec, 11:45 IST
export const T_ANIL_VIKRAM = "2026-12-03T09:40:00Z";   // Thu 3 Dec, 15:10 IST
export const T_DEEPAK = "2026-12-02T08:05:00Z";

const vikramCard = base({
  name: "Vikram Desai", title: "Purchase Manager", company: "Sahyadri Pumps Pvt. Ltd.",
  phones: [{ printed: "+91 98220 41736", label: "mobile", hiddenDigits: false }, { printed: "0231-265 4400", label: "office", hiddenDigits: false }],
  emails: ["vikram.desai@sahyadripumps.example"], website: "www.sahyadripumps.example",
  address: "Plot B-14, Shiroli MIDC, Kolhapur 416122", city: "Kolhapur", country: "India",
});

export const vikramNeha = {
  rep: "neha", at: T_NEHA_VIKRAM, read: vikramCard,
  signals: {
    note: "Needs impeller castings, approx 2,000/month. Wants sample + quote by 15th. HOT.",
    category: "buyer", categoryEvidence: ["pump maker asking to buy impeller castings"], productAsks: ["impeller castings"], monthlyQty: 2000,
    promises: [
      { kind: "sample", what: "impeller casting sample", datePhrase: "15th", sourceSnippet: "Wants sample + quote by 15th" },
      { kind: "quote", what: "quote for impeller castings, approx 2,000/month", datePhrase: "15th", sourceSnippet: "sample + quote by 15th" },
    ],
    interestWords: ["HOT"], repTemperature: "hot",
  } satisfies NoteSignals,
};

export const vikramAnil = {
  rep: "anil", at: T_ANIL_VIKRAM, read: vikramCard, // the same physical card, photographed again
  signals: {
    note: "Pump guy. Promised quote for machined shafts. Call Tue.",
    category: "buyer", categoryEvidence: ["pump maker; asked about machined shafts"], productAsks: ["machined shafts"],
    promises: [
      { kind: "quote", what: "quote for machined shafts", datePhrase: null, sourceSnippet: "Promised quote for machined shafts" },
      { kind: "call", what: "call Vikram", datePhrase: "Tue", sourceSnippet: "Call Tue" },
    ],
    repTemperature: null,
  } satisfies NoteSignals,
};

export const krishnan = {
  rep: "deepak", at: T_DEEPAK,
  read: base({
    name: "R. Krishnan", nameNative: "ர. கிருஷ்ணன்", title: "Director", company: "Krishnan Engg Works",
    phones: [{ printed: "+91 94430 XXXXX", label: "mobile", hiddenDigits: true }],
    emails: ["krishnan@krishnanengg.example"], website: "krishnanengg.example", city: "Coimbatore", country: "India",
    scripts: ["latin", "tamil"], nativeText: "கிருஷ்ணன் இன்ஜினியரிங் ஒர்க்ஸ்", unreadable: ["phone[0] last 5 digits under thumb"],
  }),
  signals: {
    note: "v. interested!!", category: "unknown", categoryEvidence: [], productAsks: [], promises: [],
    interestWords: ["v. interested!!"], repTemperature: "hot",
  } satisfies NoteSignals,
};

export const precitech = {
  rep: "anil", at: "2026-12-03T05:30:00Z",
  read: base({ company: "Precitech Solutions", phones: [{ printed: "0124-456 7210", label: "office", hiddenDigits: false }], website: "www.precitech.example" }),
  signals: { note: "", category: "unknown", categoryEvidence: [], productAsks: [], promises: [] } satisfies NoteSignals,
};

export const sofia = {
  rep: "neha", at: "2026-12-03T07:00:00Z",
  read: base({ name: "Sofia Mendes", title: "Sourcing", company: "Agro Importa Lda.", emails: ["s.mendes@agroimporta.example.pt"], city: "Porto", country: "Portugal" }),
  signals: {
    note: "Export lead. Wants ISO cert + capacity details. Visiting India in Nov?",
    category: "export_buyer", categoryEvidence: ["European tractor parts importer"], productAsks: ["tractor parts castings"],
    promises: [
      { kind: "documents", what: "send ISO certificate and capacity details", datePhrase: null, sourceSnippet: "Wants ISO cert + capacity details" },
      { kind: "visit", what: "possible plant visit during her India trip (to confirm)", datePhrase: "November", sourceSnippet: "Visiting India in Nov?" },
    ],
    repTemperature: null,
  } satisfies NoteSignals,
};

export const tiwari = {
  rep: "ravi", at: "2026-12-01T10:00:00Z",
  read: base({ name: "Manoj Tiwari", title: "Proprietor", company: "Tiwari Steel Traders", phones: [{ printed: "+91 98111 22334", label: "mobile", hiddenDigits: false }], emails: ["manoj@tiwaristeel.example"], address: "Dealers in MS/SS bars, plates & ingots · Loha Mandi, Ghaziabad", city: "Ghaziabad", country: "India" }),
  signals: { note: "Wants to SELL us raw material. Not a lead.", category: "supplier", categoryEvidence: ["wants to sell raw material to us"], productAsks: [], promises: [], supplierOffers: "raw material (steel)" } satisfies NoteSignals,
};

export const ajay = {
  rep: "ravi", at: "2026-12-02T11:20:00Z",
  read: base({ name: "Ajay Mehta", title: "Sales Executive", company: "Mehta Industrial Agencies", phones: [{ printed: "+91 99099 87654", label: "mobile", hiddenDigits: false }], address: "Authorised distributor: Bharat Precision Castings · Naroda GIDC, Ahmedabad", city: "Ahmedabad", country: "India", handwriting: null }),
  signals: {
    note: "Asked a lot of questions about our pricing. Suspicious?", category: "competitor_channel",
    categoryEvidence: ["card: authorised distributor of a competing castings maker", "asked mainly about our pricing"],
    productAsks: [], promises: [], competitorQuestions: ["our pricing"],
  } satisfies NoteSignals,
};
