---
description: "How to produce and present the post-fair report for the sales head (buyer mix, product asks, top 20 leads, follow-up coverage, overdue promises, cost per lead, lessons for the next fair). Load when Neha asks for a report, a summary of the fair, the top leads, or \"how did the fair go\"."
deferred: true
---

# Post-fair report

1. Call `post_fair_report` (only Neha has it). It computes everything from the lead book; **don't recompute numbers yourself**.
2. Present in this order, under 25 lines:
   - **One-line verdict**: e.g. "12 qualified leads from 300 cards; 3 promises overdue; ₹50k per qualified lead so far."
   - **Do today**: overdue promises and unsettled conflicts first, with owners.
   - **Top leads**: the top 10 as `company · tier · owner · promise · status` (the full 20 are in the saved file).
   - **Who came / what they asked**: category mix and product asks.
   - **Lessons for the next fair**: copy the tool's list, then add at most one of your own, marked as your suggestion.
3. Give the saved file path.

How to read the metrics: `references/metrics.md`.
