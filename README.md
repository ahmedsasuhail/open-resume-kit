<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-horizontal-dark.svg" />
    <img alt="Open Resume Kit" src="assets/brand/logo-horizontal.svg" width="420" />
  </picture>
</p>

<h3 align="center">Your resume, exactly one page, every time.</h3>

<p align="center">
  Fill in a form, get a clean, ATS-friendly A4 resume. Too long? It tells you what to trim, before a recruiter ever sees page two.
</p>

<p align="center">
  <a href="https://ahmedsasuhail.github.io/open-resume-kit/"><b>Open the editor &rarr;</b></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/ahmedsasuhail/open-resume-kit">Star on GitHub &#9733;</a>
</p>

<p align="center">
  <img alt="The editor: a form on the left, a live one-page resume on the right" src="assets/screenshots/editor-form.png" width="900" />
</p>

## Why you will like it

- **One page, guaranteed.** The page is measured as you type. Go over, and you get a plain note on how many lines to cut. The preview never shows a page that would spill onto a second sheet.
- **Private by design.** Everything runs in your browser. No account, no upload, no tracking, no ads.
- **Built for ATS.** A single column of real, selectable text in one font. No tables, no images of text, nothing for a parser to choke on.
- **Looks professional without trying.** One carefully tuned template, Inter typeface, sensible spacing.
- **Forgiving.** Spaces and line breaks are tidied for you. Broke something? One click restores the last version that passed every check.
- **Free.** For personal and non-commercial use. Fork it, learn from it, run it yourself.

## What is inside

|                   |                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Form view**     | One input per field, with character counters, plain-language problems under the field, and add, remove and reorder for every list. |
| **JSON view**     | The same data as colour-coded JSON with line numbers and word wrap, for people who prefer typing. Click a problem to jump to it.   |
| **Live preview**  | A4, to scale. Zoom, drag to move around, and a page-fill meter that goes amber, then red.                                          |
| **Save**          | Save as PDF (via the print dialog) or download your data as JSON and import it later.                                              |
| **Tools**         | Load example data, format the JSON, restore the last working version.                                                              |
| **On your phone** | Edit and Preview tabs, big touch targets, no sideways scrolling.                                                                   |

<table>
  <tr>
    <td><img alt="JSON view with colours and line numbers" src="assets/screenshots/editor-json.png" width="560" /></td>
    <td><img alt="The editor on a phone" src="assets/screenshots/editor-phone.png" width="190" /></td>
  </tr>
</table>

## Try it in 30 seconds

1. Open **https://ahmedsasuhail.github.io/open-resume-kit/**
2. Replace the example with your own details (or use **Import JSON** if you have a file).
3. Watch the page-fill meter. Trim until it is comfortably under 100%.
4. **Save, then Save as PDF.** In the print dialog pick "Save as PDF", paper A4, margins None.

## Run it yourself

Needs Node 22 or newer.

    npm install
    npm run dev
    # open http://127.0.0.1:5173

### Command line

The same checks and template work without a browser:

    cp data/resume.example.json data/resume.json    # then edit with your real data
    npm run build
    # open dist/resume.html

For a PDF, install Chromium once, then export:

    npx playwright install chromium
    npm run pdf
    # writes out/resume.pdf

## Your data

- `data/resume.json` is your real file. It is **gitignored** and never committed.
- `data/resume.example.json` is a fictional sample and the format reference.
- `schema/resume.schema.json` is the JSON Schema. Point your editor at it (add `"$schema": "../schema/resume.schema.json"` to your file) for hints and live checks. It is guidance only: the build is the final judge.

## What gets checked

- Unknown keys are rejected. LinkedIn and GitHub links are optional and must be https links on those sites.
- Length limit on every field. No emoji, hidden characters, `<` or `>`, and no word longer than 40 characters. Extra spaces and line breaks are tidied, not reported.
- Dates are `YYYY-MM`. End is not before start. Roles are newest first. Only the newest role can be the current one.
- **One page:** the height is estimated from real font widths and checked against Chromium. If the content is too tall, you are told by how many pixels.
- On screen, the HTML shows a red banner if the real page overflows.

If anything is wrong, the build prints every problem and writes nothing. Exit code 1 means invalid data, 2 means the file could not be read.

## Scripts

| Command                             | What it does                                                    |
| ----------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                       | The editor, with live preview, problems and the page-fill meter |
| `npm run build`                     | Validate `data/resume.json` and write `dist/resume.html`        |
| `npm run build -- in.json out.html` | Same, with your own paths                                       |
| `npm run pdf`                       | Write `out/resume.pdf` (one page, selectable text)              |
| `npm run calibrate`                 | Check the page estimate against real Chromium                   |
| `npm test`                          | Run the tests                                                   |
| `npm run typecheck`                 | TypeScript check                                                |
| `npm run schema`                    | Regenerate `schema/resume.schema.json`                          |
| `npm run build:app`                 | Bundle the editor as a static site                              |
| `npm run format` / `format:check`   | Prettier                                                        |
| `npm run check`                     | typecheck + test + format:check (run before every commit)       |

## Privacy

The editor runs entirely in your browser. Nothing is uploaded. It keeps your last text in this browser's local storage so a reload does not lose it. On a shared computer, clear the site data when you are done.

Resume files contain a phone number and an email. In this repository `data/resume.json`, `data/jobs/`, `dist/`, `out/` and any `.pdf` are gitignored, and the committed example is fictional.

## Support the project

If Open Resume Kit saved you an evening of nudging margins, the nicest thank-you is a **[star on GitHub](https://github.com/ahmedsasuhail/open-resume-kit)** and a mention to a friend who is job hunting. Bug reports and ideas are welcome in the [issues](https://github.com/ahmedsasuhail/open-resume-kit/issues).

Built by [@ahmedsasuhail](https://github.com/ahmedsasuhail).

## License

[PolyForm Noncommercial 1.0.0](LICENSE). You can use, change and share this code for your own and other noncommercial purposes, as long as you keep the license and copyright notice. Business use needs separate permission. This is a source-available license, not an OSI "open source" license.

## Docs

`CLAUDE.md` (rules and commands) | `ROADMAP.md` (plan) | `docs/ARCHITECTURE.md` | `docs/CONTENT-GUIDELINES.md` | `docs/DESIGN.md` | `docs/BRAND.md` | `docs/DECISIONS.md`
