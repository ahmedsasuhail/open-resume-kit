# Roadmap

Status key: [x] done, [ ] to do. Always keep one phase marked "current".

## V1: local, no UI (done, owner check open)

Goal: a working local tool and a clean repo.

- [x] JSON schema, validation, one A4 template, one-page check (built from the docs, no starter zip)
- [ ] Verified locally by the owner
- [x] Personal data protected (example file committed, real file ignored)
- [x] Pure core (schema, metrics, render, format) plus Node-only font loader
- [x] JSON Schema file generated
- [x] Prettier, `.nvmrc`, `.editorconfig`, CI
- [x] Docs in place

Done when: owner runs `npm run build` on their real data and the page looks right.

## V2: PDF export (done)

Goal: `npm run pdf` writes `out/resume.pdf`.

- [x] Playwright with Chromium. A4, print backgrounds on, fonts already embedded (`npm run pdf`)
- [x] Fails unless the PDF has exactly one page
- [x] **Calibration check** (`npm run calibrate`): example plus four generated near-maximum resumes, fails if the estimate is lower than the real height. Runs in CI.
- [x] Output `out/resume.pdf` by default, or a path you give. `out/` is gitignored
- [ ] Output names from the person and role (small extension, later)

Done when: PDF is one page, text is selectable, fonts look the same as the HTML.

## V3: local UI (CURRENT)

Goal: edit data and see the resume change live, with all checks.

- [x] Vite app, run locally (`npm run dev`)
- [x] "Edit as JSON" mode: editor with line numbers, Format, drag and drop. Live preview in an iframe using `renderResume`. The preview reloads 150 ms after the last keystroke, and not at all if the page did not change
- [x] Validation in the browser with the **same** `parseResume`. Problems list the field path, and clicking one jumps to that place in the JSON. Page-fill meter (estimate vs limit)
- [x] Mobile layout: Edit / Preview tabs on screens up to 900 px, problem count on the Edit tab, 40 px tap targets
- [x] Word wrap in the editor, on by default, with a Wrap toggle (the choice is remembered). Line numbers follow wrapped lines
- [x] Preview zoom bar: minus, plus, percentage and Fit (25% to 200%). Ctrl or Cmd + scroll also zooms, which covers a laptop trackpad pinch. Hold the left mouse button and drag to move around the page (grab cursor). Pinch on a touch screen is not built yet
- [x] Invalid data is never previewed as if it were fine: the preview is covered and Print is disabled
- [x] Buttons: load file, load example, download JSON, print / save as PDF (browser print dialog)
- [x] "Edit fields" mode: a form with one input per field, the default mode. Add, remove and reorder roles, bullets, skills, certifications and education. Character counters and item limits come from the schema. Problems show under the field. "Edit as JSON" stays as the advanced mode, and both edit the same data
- [ ] Form extras: drag to reorder, undo, and a way to keep the page one line shorter (for example "shorten this bullet" hints)
- [ ] Download PDF from the UI through the V2 exporter (needs a small local server, so it waits for V4)

Done when: invalid data cannot be previewed as if it were fine, and fixing it updates the preview at once.

## V4: API and MCP

Goal: let Claude (and scripts) use the kit.

- Local HTTP server: `POST /validate`, `POST /render` (returns HTML), `POST /pdf` (returns PDF). JSON in, JSON errors out (same messages as the CLI).
- Small MCP server wrapping the same functions: tools `validate_resume`, `render_resume`, `export_pdf`, and a resource for the JSON Schema.
- Bind to localhost only. No auth needed locally; no data stored.
  Done when: Claude can call `validate_resume`, fix the errors it reports, and get a PDF.

## V5: GitHub Pages (done for the editor)

Goal: a public, free deployment of the editor using **fictional sample data only**.

- [x] The example data is a fictional person (Jordan Rivera). Keep it that way
- [x] `.github/workflows/deploy.yml` builds `app/` and publishes it to GitHub Pages. It runs only when the owner starts it from the Actions tab. The real data never enters the workflow
- [x] Repository is public (Pages needs it on a free account)
- [ ] Short notice on the page that text is kept in the browser's local storage only
- [ ] Optional: a custom domain

## V6: custom data with the chat assistant

Goal: per-job resumes.

- The assistant gets the job description plus the owner's master resume, scores the match, and writes a tailored JSON following `docs/CONTENT-GUIDELINES.md`.
- The JSON is validated by the kit (CLI or API). The owner reviews the PDF and applies.
- Per-job files go in `data/jobs/<company-role>.json` (gitignored).

## Short-term extensions (small, any time after V1)

- `npm run validate -- file.json` : validate only, no render. Option `--json` for machine-readable errors. Exit codes: 0 ok, 1 invalid, 2 cannot read file.
- Optional sections: Projects, Languages. Needs a budget update in `estimateHeight()`.
- A second template (registry in `src/templates/`). Each template has its own budget constants.
- Show the page-fill percentage as a bar in the HTML (screen only).
- A `calibrate` script (see V2).
- Output file naming from the person and role.
