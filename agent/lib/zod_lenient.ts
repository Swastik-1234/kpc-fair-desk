// Tolerant input types for tool schemas. Models (Sarvam in particular) send
// numbers and booleans as strings ("2000", "2,000", "null", "false"). Rejecting
// them makes the model retry the same call forever; normalising is safer.
import { z } from "zod";

const blank = (v: unknown) => v === null || v === undefined || (typeof v === "string" && /^(|null|none|n\/a|na|unknown|undefined)$/i.test(v.trim()));

/** number | numeric string ("2,000", "~2000/month" → 2000) | null-ish → null */
export const numOrNull = () =>
  z.preprocess((v) => {
    if (blank(v)) return null;
    if (typeof v === "number") return v;
    if (typeof v === "string") { const m = v.replace(/,/g, "").match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : null; }
    return v;
  }, z.number().nullable());

/** boolean | "true"/"false"/"yes"/"no" */
export const bool = () =>
  z.preprocess((v) => (typeof v === "string" ? /^(true|yes|y|1)$/i.test(v.trim()) : v), z.boolean());

/** string | null-ish → null */
export const strOrNull = () => z.preprocess((v) => (blank(v) ? null : v), z.string().nullable());

/** array that a model may send as a JSON string or a comma list */
export const list = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess((v) => {
    if (blank(v)) return [];
    if (typeof v === "string") { try { const p = JSON.parse(v); return Array.isArray(p) ? p : [p]; } catch { return v.split(",").map((x) => x.trim()).filter(Boolean); } }
    return v;
  }, z.array(item));
