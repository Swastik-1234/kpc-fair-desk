// Read-only file access, so the agent can open skill reference files
// (skills/<name>/references/*.md) and attachments. No write, no shell.
import { readFile } from "eve/tools/read_file";

export default {
  ...readFile,
  description:
    "Open a skill's reference file, using the exact path the skill names (e.g. skills/export-buyer/references/eu-email-rules.md). " +
    "Cards, contacts, promises and drafts are NOT files: look them up with lead_book (view find / account). Card photos are read with read_card.",
} as typeof readFile;
