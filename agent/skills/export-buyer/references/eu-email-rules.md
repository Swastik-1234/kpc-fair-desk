# EU email rules (not legal advice)

- A business card handed over at a fair supports a **one-to-one follow-up about what was discussed** (legitimate interest). It is not consent for newsletters.
- Germany is stricter (UWG §7): keep it strictly 1:1 and on-topic; no marketing blasts.
- Every email to an EU contact ends with this line, verbatim:
  > We hold your business contact details only to follow up on our conversation at the fair. If you'd prefer not to hear from us, just reply "no thanks" and we'll remove them.
- If they reply "no thanks" or object: call `update_contact` with `doNotContact: true`. This suppresses every rep and channel.
