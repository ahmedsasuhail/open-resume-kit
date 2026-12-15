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

- [x] Vite app, run locally (`npm run dev`) and deployed to GitHub Pages
- [x] **Form** view (default): one input per field, add, remove and reorder, character counters from the schema, plain-language problems under the field
- [x] **JSON** view: colour-coded JSON with line numbers and word wrap (a Wrap button), click a problem to jump to it, drag and drop a file
- [x] Both views edit the same data and stay in sync
- [x] Live preview in an iframe using `renderResume`, reloaded 150 ms after the last keystroke and not at all if the page did not change
- [x] Invalid data is never previewed as if it were fine: the preview is covered and Save as PDF is disabled
- [x] Page-fill meter, zoom bar (25% to 200%, Ctrl or Cmd + scroll), drag to pan
- [x] Mobile layout: Edit / Preview tabs, 40 px tap targets, menus that stay on screen
- [x] Light top bar in the brand palette, with **Import JSON**, a **Tools** menu (load example, format JSON, restore last working version) and a **Save** menu (Save as PDF, Download as JSON)
- [x] **Restore last working version**: the last text that passed every check is kept, so a broken edit never leaves you stuck
- [x] Welcome note on first load (free to use, a nudge to star the repo, tips and quirks), reopened with the ? button
- [x] GitHub link, credits and the local-storage notice
- [x] Spaces and line breaks are tidied by the schema instead of reported
- [ ] Form extras: drag to reorder, undo, and per-field "shorten this" hints when the page is over
- [ ] Download PDF directly from the UI through the V2 exporter (needs a small local server, so it waits for V4)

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
- [x] Notice that text is kept in the browser's local storage only (in the welcome note and the README)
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
