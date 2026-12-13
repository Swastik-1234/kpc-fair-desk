import { askQuestion } from "eve/tools/ask_question";

// eve's built-in, with a shorter description: the default one is ~1,300 characters of generic
// usage advice, re-sent on every model call. When to ask is covered in instructions.md and card-triage.
export default {
  ...askQuestion,
  description:
    "Ask the rep one focused question and wait for the answer. For a choice, give 2–3 options, recommended first; " +
    "no 'Other' option (they can type). Use it instead of asking in plain text. If the status is 'unavailable', continue and state your assumption.",
} as typeof askQuestion;
