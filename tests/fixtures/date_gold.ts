// Gold set for date resolution. Anchors are fair days, IST:
//   A = Wed 2 Dec 2026 14:30 IST, B = Thu 3 Dec 2026 14:30 IST, C = Tue 1 Dec 2026 14:30 IST,
//   N = Thu 3 Dec 2026 01:30 IST (late night; still 2 Dec in UTC).
// `ambiguous: true` = a good resolver must FLAG it (a human should confirm).
export const ANCHORS = { A: "2026-12-02T09:00:00Z", B: "2026-12-03T09:00:00Z", C: "2026-12-01T09:00:00Z", N: "2026-12-02T20:00:00Z" } as const;
export interface DateGold { a: keyof typeof ANCHORS; phrase: string; date?: string; window?: [string, string]; ambiguous?: boolean; none?: boolean }
export const DATE_GOLD: DateGold[] = [
  { a: "A", phrase: "Tue", date: "2026-12-08" }, { a: "A", phrase: "tuesday", date: "2026-12-08" },
  { a: "A", phrase: "next Tuesday", date: "2026-12-08", ambiguous: true }, { a: "A", phrase: "Friday", date: "2026-12-04" },
  { a: "A", phrase: "fri", date: "2026-12-04" }, { a: "A", phrase: "next fri", date: "2026-12-11", ambiguous: true },
  { a: "A", phrase: "Wed", date: "2026-12-09", ambiguous: true }, { a: "A", phrase: "Saturday", date: "2026-12-05" },
  { a: "A", phrase: "Monday", date: "2026-12-07" }, { a: "A", phrase: "Sunday", date: "2026-12-06" },
  { a: "A", phrase: "15th", date: "2026-12-15" }, { a: "A", phrase: "by 15th", date: "2026-12-15" },
  { a: "A", phrase: "15", date: "2026-12-15" }, { a: "A", phrase: "1st", date: "2027-01-01" },
  { a: "A", phrase: "31st", date: "2026-12-31" }, { a: "A", phrase: "15 tarikh", date: "2026-12-15" },
  { a: "A", phrase: "15 Dec", date: "2026-12-15" }, { a: "A", phrase: "Dec 15", date: "2026-12-15" },
  { a: "A", phrase: "15/12", date: "2026-12-15" }, { a: "A", phrase: "15-12-2026", date: "2026-12-15" },
  { a: "A", phrase: "5/1", date: "2027-01-05" }, { a: "A", phrase: "10 Jan", date: "2027-01-10" },
  { a: "A", phrase: "Jan 10th", date: "2027-01-10" }, { a: "A", phrase: "tomorrow", date: "2026-12-03" },
  { a: "A", phrase: "kal", date: "2026-12-03", ambiguous: true }, { a: "A", phrase: "aaj", date: "2026-12-02" },
  { a: "A", phrase: "today", date: "2026-12-02" }, { a: "A", phrase: "parso", date: "2026-12-04", ambiguous: true },
  { a: "A", phrase: "day after tomorrow", date: "2026-12-04" }, { a: "A", phrase: "in 3 days", date: "2026-12-05" },
  { a: "A", phrase: "3 din mein", date: "2026-12-05" }, { a: "A", phrase: "in 2 weeks", date: "2026-12-16" },
  { a: "A", phrase: "next week", window: ["2026-12-07", "2026-12-12"] }, { a: "A", phrase: "agle hafte", window: ["2026-12-07", "2026-12-12"] },
  { a: "A", phrase: "end of month", date: "2026-12-31" }, { a: "A", phrase: "month end", date: "2026-12-31" },
  { a: "A", phrase: "November", window: ["2027-11-01", "2027-11-30"], ambiguous: true }, { a: "A", phrase: "in November", window: ["2027-11-01", "2027-11-30"], ambiguous: true }, // Nov ended 2 days ago: next year, or a stale note? Ask.
  { a: "A", phrase: "early Jan", window: ["2027-01-01", "2027-01-10"] }, { a: "A", phrase: "mid jan", window: ["2027-01-11", "2027-01-20"] },
  { a: "A", phrase: "late december", window: ["2026-12-21", "2026-12-31"], ambiguous: true },
  { a: "A", phrase: "somvar", date: "2026-12-07" }, { a: "A", phrase: "shukravar", date: "2026-12-04" },
  { a: "A", phrase: "mangalvar tak", date: "2026-12-08" }, { a: "A", phrase: "15 ko", date: "2026-12-15" },
  { a: "A", phrase: "Tue tak", date: "2026-12-08" }, { a: "A", phrase: "asap", none: true, ambiguous: true },
  { a: "A", phrase: "soon", none: true, ambiguous: true },
  { a: "B", phrase: "Tuesday", date: "2026-12-08" }, { a: "B", phrase: "Thursday", date: "2026-12-10", ambiguous: true },
  { a: "B", phrase: "15th", date: "2026-12-15" }, { a: "B", phrase: "3rd", date: "2026-12-03", ambiguous: true }, // said on the 3rd: today, flagged to confirm (could mean next month)
  { a: "B", phrase: "kal", date: "2026-12-04", ambiguous: true }, { a: "B", phrase: "next Monday", date: "2026-12-07", ambiguous: true },
  { a: "C", phrase: "Tue", date: "2026-12-08", ambiguous: true }, { a: "C", phrase: "Wednesday", date: "2026-12-02" },
  { a: "C", phrase: "next week", window: ["2026-12-07", "2026-12-12"] }, { a: "C", phrase: "30/11", date: "2027-11-30", ambiguous: true },
  { a: "N", phrase: "tomorrow", date: "2026-12-04" }, { a: "N", phrase: "today", date: "2026-12-03" },
  // Devanagari, as Sarvam returns Hindi voice notes
  { a: "A", phrase: "15 तारीख तक", date: "2026-12-15" }, { a: "A", phrase: "१५ तारीख", date: "2026-12-15" },
  { a: "A", phrase: "कल", date: "2026-12-03", ambiguous: true }, { a: "A", phrase: "परसों", date: "2026-12-04", ambiguous: true },
  { a: "A", phrase: "अगले हफ्ते", window: ["2026-12-07", "2026-12-12"] }, { a: "A", phrase: "मंगलवार तक", date: "2026-12-08" },
];
