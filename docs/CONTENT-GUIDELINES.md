# Content guidelines (for whoever writes the JSON)

Use `schema/resume.schema.json` as a guide for shape and length limits. It is guidance only: the build is the final judge (it also checks date order and the one-page budget).

## Hard rules

1. **Never invent.** Only select and rephrase facts that exist in the owner's real resume or master notes. No new employers, titles, dates, tools, numbers or certificates.
2. **Numbers** (users, percentages, team sizes) only if the owner gave them.
3. Keep dates and job titles exactly as in the real record.
4. Plain text only: no emoji, no markup, no special symbols, no tables. Extra spaces and line breaks are tidied automatically, so you do not need to remove them.

## Style

- Bullets start with a verb in past tense (Built, Moved, Refactored). One idea per bullet. Aim for 90 to 150 characters (hard limit 170).
- Summary: 2 to 3 lines (hard limit 300 characters). Say who, how many years, main stack, and one focus.
- Put the most relevant roles and bullets first. Remove weak bullets before shortening strong ones.
- Skills are key/value rows (max 6 rows). Use the words the job description uses when they are true for the owner.
- Certifications: name plus a short description. No expiry status. Max 4.
- Role order is newest first.

## Fitting one page

- Check the page-fill percentage printed by `npm run build`. Keep it under 100%.
- If it does not fit: shorten the summary, remove the weakest bullet of the oldest role, then shorten long bullets. Do not shrink fonts or margins.

## Files

- Real master data: `data/resume.json` (ignored by git).
- Tailored per-job files: `data/jobs/<company-role>.json` (ignored by git).
- Sample and format reference: `data/resume.example.json`.
