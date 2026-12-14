# KPC Fair Desk · IndiaMART hackathon, Problem 6 "The Expo Aftermath"

## Links
- **Live demo:** https://kpc-fair-desk.onrender.com
- **Rep phone app:** https://kpc-fair-desk.onrender.com/rep
- **Code (GitHub):** https://github.com/Swastik-1234/kpc-fair-desk

The live demo runs on free hosting, so the first visit may take about 50 s to wake. All people and companies are fictional, and messages are dry-run (nothing is really sent).

## Try it in 5 minutes
1. **Home:** what needs the sales head today, the follow-up window, the team.
2. **Inbox → Conflicts → Sahyadri Pumps:** two reps promised one buyer different things. Pick the lead and watch both reps' promises merge into one message.
3. **Companies → Sahyadri Pumps:** the card photo, a score with its reasons, every field with its source, and who on our team met them.
4. **Ask agent** (⌘J) on any company → **Draft follow-up:** the agent works in place, and the draft comes with its policy checklist.
5. **Rep app** (`/rep`) → **Scan:** photograph a card or record a voice note in Hindi, Hinglish, Gujarati or Tamil, then watch it being read field by field.
6. **Reports** and **Audit log:** speed to lead against the exhibitor benchmark, and proof that nothing was merged wrongly or sent unapproved.

## What is in this zip
The full source: the eve agent (`agent/`: tools, skills, a subagent, hooks, schedules, channels), the desk and rep app (`web/`), evals (`evals/`), tests (`tests/`) and benchmarks (`scripts/bench/`).
- **README.md:** what it does, the eve features used and why, how to run it, environment variable names, example conversations, eval scores, and answers to the brief's questions.
- **DESIGN.md:** the design.
- **docs/PAR_GAP.md:** the feature-by-feature comparison with the best existing products. The research behind it is in `reports/`.

Run locally (Node 24): `npm install`, copy `.env.example` to `.env.local` and add `SARVAM_API_KEY` and `GEMINI_API_KEY`, then `npm run seed`, `npx eve dev`, and `npm run desk` → http://localhost:2100.
