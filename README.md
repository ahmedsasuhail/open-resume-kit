# open-resume-kit

**Your resume, exactly one page, every time.** Drop in a JSON file and get a clean, ATS-friendly A4 resume. Too long or broken? It tells you what to fix before you ever see a bad page.

One template. No server, no UI (yet). HTML now, PDF next (see `ROADMAP.md`).

## Quick start

Needs Node 22 or newer.

    npm install
    cp data/resume.example.json data/resume.json    # then edit with your real data
    npm run build
    # open dist/resume.html in a browser

To get a PDF for now: open `dist/resume.html`, print, destination "Save as PDF", paper A4, margins None. A PDF export command is planned.

## Your data

- `data/resume.json` is your real file. It is **gitignored** and never committed.
- `data/resume.example.json` is a fictional sample and the format reference.
- `schema/resume.schema.json` is the JSON Schema. Point your editor at it (add `"$schema": "../schema/resume.schema.json"` to your file) for hints and live checks. It is guidance only: the build is the final judge.

## What gets checked

- Unknown keys are rejected. LinkedIn and GitHub links are optional and must be https links on those sites.
- Length limit on every field. No emoji, hidden characters, `<` or `>`, and no word longer than 40 characters.
- Dates are `YYYY-MM`. End is not before start. Roles are newest first. Only the newest role can end in `Present`.
- **One page:** the height is estimated from real font widths. If the content is too tall, the build fails and says by how many pixels.
- On screen, the HTML shows a red banner if the real page overflows.

If anything is wrong, the build prints every problem and writes nothing. Exit code 1 means invalid data, 2 means the file could not be read.

## Scripts

| Command                             | What it does                                              |
| ----------------------------------- | --------------------------------------------------------- |
| `npm run build`                     | Validate `data/resume.json` and write `dist/resume.html`  |
| `npm run build -- in.json out.html` | Same, with your own paths                                 |
| `npm test`                          | Run the tests                                             |
| `npm run typecheck`                 | TypeScript check                                          |
| `npm run schema`                    | Regenerate `schema/resume.schema.json`                    |
| `npm run format` / `format:check`   | Prettier                                                  |
| `npm run check`                     | typecheck + test + format:check (run before every commit) |

## Privacy

Resume files contain a phone number and an email. `data/resume.json`, `data/jobs/`, `dist/`, `out/` and any `.pdf` are gitignored. The committed example is fictional.

## License

[PolyForm Noncommercial 1.0.0](LICENSE). You can use, change and share this code for your own and other noncommercial purposes, as long as you keep the license and copyright notice. Business use needs separate permission. This is a source-available license, not an OSI "open source" license.

## Docs

`CLAUDE.md` (rules and commands) | `ROADMAP.md` (plan) | `docs/ARCHITECTURE.md` | `docs/CONTENT-GUIDELINES.md` | `docs/DESIGN.md` | `docs/DECISIONS.md`
