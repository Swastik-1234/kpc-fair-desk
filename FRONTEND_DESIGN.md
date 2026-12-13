# Fair Desk: frontend design brief

Every screen decision below traces to a line in the problem statement, a person's job, or a measured constraint. If it doesn't, it isn't on screen.

## 1. Who looks at what, when, on what

| Person | Device and moment | What they need in 10 seconds | Surface |
|---|---|---|---|
| **Neha** (sales head) | Laptop, Monday morning after the fair, then twice a day for 10 days | Which leads matter, who owns each, what was promised, what is about to slip, and what only she can decide | **Desk** (web, wide) |
| **Anil, Deepak, Ravi, and Neha as a rep** | Phone, at the stall or in a cab, one hand, bad network | "Did it read the card right? What does it need from me? Here's my draft, approve it." | **Telegram** (production) + **Rep view** (phone-sized web, demo and fallback) |
| **A judge / reviewer** | Laptop, 5 minutes, reading the README | That the agent's judgement is visible and checkable | Desk "Trust" view + README |

Design consequence: two different products. A **dense, calm desk** for decisions, and a **thumb-first phone flow** for capture and approval. The current single desktop chat page serves neither well.

## 2. Jobs, in Neha's words (from the brief)

1. "Which 20 leads matter, who owns each, what was promised?" → **Top leads**, ranked, owner and promise on the same line.
2. "Two of my people promised Vikram different things." → **Conflicts first**, side by side, a suggested lead, a one-click settle that still goes through her approval.
3. "Nothing goes out sloppy or behind someone's back." → **Approvals**: the actual draft, what it's grounded in, who must approve; she can approve only where she is an approver.
4. "Quotes and samples don't slip." → **Promises by date**, overdue in red with the owner's face. "Undated promises" is its own list, because those are the ones that slip.
5. "Don't throw away suppliers and competitors." → **Not leads**: suppliers for purchase, competitor intel, unclassified cards waiting for a decision.
6. "How do I know it didn't merge two people or miss a deadline?" → **Trust**: invariant checks with counts, every merge with its evidence, human decisions.
7. "Was the ₹6 lakh worth it, and what do we change next time?" → **Report**.

## 3. What is deliberately NOT on screen

- **No "AI assistant" chat panel on the desk.** Neha decides; she doesn't chat to decide. Chat lives on the phone surface.
- **No vanity charts** (cards per hour, sentiment gauges). Every number sits next to its target or threshold: coverage vs 100% within 48 h; day N of the 10-day window.
- **No editable CRM grid.** The agent and the reps write; the desk shows and decides. Editing happens through the agent, so every change goes through the same rules and the audit trail.
- **No raw model output, token counts or "confidence %".** People see decisions and evidence (the photo, the note, the hard key), not model internals.
- **No decorative motion.** Things move only when state changes (a draft arriving, an approval landing).

## 4. Information architecture

Desk (left rail, counts show what needs attention):
- **Today**: needs-you (conflicts → approvals → overdue), coming due, questions the agent asked, going cold
- **Leads**: top 20 → account drawer (photo, notes, why, promises, messages, audit)
- **Promises**: by date / undated / kept
- **Not leads**: suppliers · competitor intel · unclassified
- **Trust**: guarantees · merges with evidence · human decisions · latest checks
- **Report**: one-line verdict, mix, asks, economics, lessons, top leads

Rep view (phone): Capture (camera + note + voice) → card result → the agent's question as buttons → drafts to approve → my promises today.

## 5. Visual language (to be chosen in the direction lab)

Fixed principles, whichever direction wins:
- **Colour has jobs:** one brand accent; tier colours (HOT / WARM / COLD) and state colours (overdue, conflict, ok) are never the brand colour. People are identified by a consistent avatar colour each (Neha, Anil, Deepak, Ravi), so ownership is scannable.
- **Type:** a display face for page titles and the one-line verdict, a UI sans, **mono for every number** (dates, ₹, counts, phone digits) so columns align. **Noto Sans Tamil, Gujarati and Devanagari** for native names (R. Krishnan's Tamil name must render as well as his Latin one).
- **Indian formats:** ₹ in lakh/crore (₹1.4 Cr, not ₹14,000,000), dates as "Tue 15 Dec", IST everywhere, the year shown only when it isn't this year.
- **Hidden digits:** rendered visibly masked (`94430 •••••`), with a "never guessed" mark. Uncertainty is shown as uncertainty.
- **Density:** the desk is for a professional; 14 px base and tabular data, but every row has a primary line and a muted secondary line.
- **Themes:** light "paper" and dark; both first-class. The desk follows the OS by default, with a toggle.

## 6. States

- **Empty:** tell the user what to do ("Send card photos from Telegram or the Rep view"), never a blank card.
- **Loading:** skeleton rows in the real layout; no spinners over the whole page.
- **Agent offline:** the desk still works read-only from the lead book; actions are disabled with a reason.
- **Errors:** a plain sentence plus what to do; never a stack trace.

## 7. Accessibility

- Contrast ≥ 4.5:1 for text in both themes.
- Colour is never the only signal: tier and status chips carry text.
- Every action is reachable by keyboard: drawer opens on Enter, Esc closes it, focus is visible.
- Touch targets ≥ 44 px on the phone view.
- `prefers-reduced-motion` respected.

## 8. Process

1. **Direction lab:** the same real "Today" screen in three distinct directions, live data, light and dark. The user picks.
2. Build the chosen direction across the desk.
3. Build the phone Rep view in the same language.
4. Verify: screenshots at 1440, 1024 and 390 px, both themes, keyboard pass, empty/loading/error states.
