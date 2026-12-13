// The seller's facts as a skill, GENERATED from lib/facts.ts at build time.
// The same object feeds the send policy's claim guard, so what the agent is
// told it may say and what the code lets out can never drift apart.
import { defineSkill } from "eve/skills";
import { SELLER } from "../lib/facts.ts";

const p = SELLER;
const productRows = p.products
  .map((x) => `| ${x.label} | ${x.process} | ${"priceInrPerKg" in x && x.priceInrPerKg ? `₹${x.priceInrPerKg[0]}–${x.priceInrPerKg[1]}/kg` : "priceInrPerPiece" in x && x.priceInrPerPiece ? `₹${x.priceInrPerPiece[0]}–${x.priceInrPerPiece[1]}/pc` : "—"} |`)
  .join("\n");

export default defineSkill({
  description:
    "Facts about our company (Kathiawar Precision Castings, Rajkot): capabilities, materials, certificates, capacity, lead times, documents, export terms. Load before stating ANY fact about us in a draft or answer.",
  content: `# ${p.name} (${p.short})
${p.address} · ${p.website}

**The only numbers you may state about us are the ones on this page.** The send policy blocks any other lead time, capacity, weight or percentage in a draft.

## Certification
${p.certifications.map((c) => `- ${c}`).join("\n")}
- **Not certified** for IATF 16949, AS9100, PED or ISO 14001. Never imply otherwise.

## Capacity
- Investment castings: about **${p.capacity.investmentCastingTonnesPerMonth} tonnes / month**
- Part weight: **${p.capacity.minCastingWeightKg}–${p.capacity.maxCastingWeightKg} kg**
- **${p.capacity.cncMachiningCentres} CNC machining centres**

## Processes
${p.processes.map((x) => `- ${x}`).join("\n")}

## Materials
- Stainless: ${p.materials.stainless.join(", ")}
- Carbon / alloy: ${p.materials.carbonAlloy.join(", ")}
- EU equivalents (export buyers): ${Object.entries(p.materials.euEquivalents).map(([a, b]) => `${a} ≈ ${b}`).join("; ")}

## What we make (internal list-price bands: never put these in a first message)
| Product | Process | Internal band |
|---|---|---|
${productRows}

## Lead times
- Samples: **${p.leadTimes.sampleDays[0]}–${p.leadTimes.sampleDays[1]} days** from drawing approval
- Production: **${p.leadTimes.productionWeeks[0]}–${p.leadTimes.productionWeeks[1]} weeks**

## Export
- ${p.exportExperience}
- Incoterms: ${p.incoterms.join(", ")}
- ${p.plantVisit}

For the documents we can send, read \`references/documents.md\`.`,
  files: {
    "references/documents.md": `# Documents we can send

| Document | When to offer |
|---|---|
| ISO 9001:2015 certificate (PDF) | Any buyer who asks about quality systems; always for export buyers |
| Capacity & machine list (1 page) | When asked about capacity, or for any buyer above 500 pcs/month |
| Material test certificate format (EN 10204 3.1) | Valves, pumps, export, or when a grade is specified |
| Sample dimensional report | Together with a sample |
| Company profile (2 pages) | First message to a new buyer, if they asked "what do you make" |

Attach only what the buyer asked for. A price list is **never** an attachment in a first message.`,
  },
});
