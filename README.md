<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-horizontal-dark.svg" />
    <img alt="Open Resume Kit" src="assets/brand/logo-horizontal.svg" width="420" />
  </picture>
</p>

**Your resume, exactly one page, every time.** Drop in a JSON file and get a clean, ATS-friendly A4 resume. Too long or broken? It tells you what to fix before you ever see a bad page.

One template. HTML and PDF. A UI and an API are planned (see `ROADMAP.md`).

**Try it in your browser:** https://ahmedsasuhail.github.io/open-resume-kit/ (the editor runs entirely in your browser; nothing is uploaded; it works on phones too).

## Quick start

Needs Node 22 or newer.

    npm install
    cp data/resume.example.json data/resume.json    # then edit with your real data
    npm run build
    # open dist/resume.html in a browser

For a PDF, install Chromium once, then export:

    npx playwright install chromium
    npm run pdf
    # writes out/resume.pdf

Or edit in the browser, with live preview and checks. "Edit fields" is a form with one input per field; "Edit as JSON" is for power users:

    npm run dev
    # open http://127.0.0.1:5173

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

| Command                             | What it does                                               |
| ----------------------------------- | ---------------------------------------------------------- |
| `npm run build`                     | Validate `data/resume.json` and write `dist/resume.html`   |
| `npm run build -- in.json out.html` | Same, with your own paths                                  |
| `npm run dev`                       | Local editor with live preview, errors and page-fill meter |
| `npm run pdf`                       | Write `out/resume.pdf` (one page, selectable text)         |
| `npm run calibrate`                 | Check the page estimate against real Chromium              |
| `npm test`                          | Run the tests                                              |
| `npm run typecheck`                 | TypeScript check                                           |
| `npm run schema`                    | Regenerate `schema/resume.schema.json`                     |
| `npm run format` / `format:check`   | Prettier                                                   |
| `npm run check`                     | typecheck + test + format:check (run before every commit)  |

## Privacy

The local editor runs only on your machine (127.0.0.1). Nothing is uploaded. It keeps your last text in this browser's local storage so a reload does not lose it. Clear site data for 127.0.0.1:5173 to remove it, and do not use it on a shared computer with real data.

Resume files contain a phone number and an email. `data/resume.json`, `data/jobs/`, `dist/`, `out/` and any `.pdf` are gitignored. The committed example is fictional.

## License

[PolyForm Noncommercial 1.0.0](LICENSE). You can use, change and share this code for your own and other noncommercial purposes, as long as you keep the license and copyright notice. Business use needs separate permission. This is a source-available license, not an OSI "open source" license.

## Docs

`CLAUDE.md` (rules and commands) | `ROADMAP.md` (plan) | `docs/ARCHITECTURE.md` | `docs/CONTENT-GUIDELINES.md` | `docs/DESIGN.md` | `docs/BRAND.md` | `docs/DECISIONS.md`
