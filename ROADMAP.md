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

## V2: PDF export (CURRENT)

Goal: `npm run pdf` writes `out/resume.pdf`.

- [x] Playwright with Chromium. A4, print backgrounds on, fonts already embedded (`npm run pdf`)
- [x] Fails unless the PDF has exactly one page
- [x] **Calibration check** (`npm run calibrate`): example plus four generated near-maximum resumes, fails if the estimate is lower than the real height. Runs in CI.
- [x] Output `out/resume.pdf` by default, or a path you give. `out/` is gitignored
- [ ] Output names from the person and role (small extension, later)

Done when: PDF is one page, text is selectable, fonts look the same as the HTML.

## V3: local UI

Goal: edit data and see the resume change live, with all checks.

- Vite app, run locally (`npm run dev`).
- JSON editor first (form later). Live preview in an iframe using `renderResume`.
- Validation runs in the browser with the **same** `parseResume`. Show errors next to the field path and a **page-fill meter** (estimate vs limit).
- Buttons: load file, download JSON, download PDF (calls V2 or the browser print).
  Done when: invalid data cannot be previewed as if it were fine, and fixing it updates the preview at once.

## V4: API and MCP

Goal: let Claude (and scripts) use the kit.

- Local HTTP server: `POST /validate`, `POST /render` (returns HTML), `POST /pdf` (returns PDF). JSON in, JSON errors out (same messages as the CLI).
- Small MCP server wrapping the same functions: tools `validate_resume`, `render_resume`, `export_pdf`, and a resource for the JSON Schema.
- Bind to localhost only. No auth needed locally; no data stored.
  Done when: Claude can call `validate_resume`, fix the errors it reports, and get a PDF.

## V5: GitHub Pages demo

Goal: a public demo of the template using **fictional sample data only**.

- The example data is already a fictional person (Jordan Rivera). Keep it that way.
- GitHub Actions builds and deploys `dist/`. The real data never enters the workflow.
- Only after V2 is verified. The owner will ask for this explicitly.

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
