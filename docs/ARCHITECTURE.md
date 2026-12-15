# Architecture

## Data flow

JSON file -> `parseResume()` (Zod schema, text rules, date rules, page budget) -> `renderResume(resume, { fontCss })` -> HTML string -> file (`build.ts`). `pdf.ts` adds HTML -> PDF with Playwright (A4, print backgrounds, fails unless the PDF has exactly one page).

## Pure core and Node shell

- **Pure core** (no `node:` imports, runs in Node and in a browser): `src/schema.ts`, `src/metrics.ts`, `src/render.ts`, `src/format.ts`.
- **Node shell**: `src/build.ts` (CLI, file IO), `src/fonts.node.ts` (reads woff2 files and returns `@font-face` CSS), `src/generate-schema.ts` (writes the JSON Schema), `src/pdf.ts` (HTML to PDF with Playwright and Chromium), `src/pdf-pages.ts` (counts PDF pages), `src/calibrate.ts` (estimate vs real Chromium).
- **Browser app** (`app/`, built with Vite, local only; it is also the site on GitHub Pages): `app/main.ts` imports the pure core (`parseResume`, `estimateHeight`, `renderResume`) and nothing from Node. Fonts are served as files by Vite instead of base64. The preview is an iframe with `srcdoc`, scaled to fit.
  - **Two views, one source of data.** The JSON text is the source. **Form** (`app/fields.ts`) is built by hand from it and rewrites the text on every change; **JSON** edits the text directly. The form needs valid JSON, so switching to it is refused with a notice if the text has a typo.
  - **Checks and preview.** Checks and the page-fill meter run on every keystroke (about a millisecond). The iframe reloads 150 ms after the last keystroke, and only if the generated HTML changed.
  - **Form details.** Every field has the same shape (a label row with the counter and buttons on the right, then the input, then any problem), so rows stay lined up. Character counters, item limits and year ranges are read from the Zod schema through its JSON Schema (`app/limits.ts`), so no limit is written twice. An emptied optional field is removed from the JSON.
  - **Problem wording.** `app/messages.ts` turns the schema's rule-style messages into sentences that say what to do. The schema's own messages stay short and exact for the command line and tests. Problems sit under their field, or under the nearest card that exists (`app/paths.ts`); whole-page problems such as "too tall" show as a banner with steps. A field's problem shows when you leave it, except limits and bad characters, which show at once; the empty fields of a just-added item stay quiet until you type or press "Show first problem".
  - **JSON colours.** `app/highlight.ts` tokenizes the text into a `<pre>` that sits behind the (transparent) textarea, sized to the textarea's inner width and scrolled with it, so the coloured text is exactly under the typed text. It is a small function with tests, not a library. With word wrap on, `drawGutter` lays the same text out in a hidden copy (`#mirror`) and sizes each line-number row to its wrapped height; the same measurements place the cursor when a problem is clicked.
  - **Last working version.** Every text that passes all the checks is stored as the last good one (`open-resume-kit:last-good`). While there are problems, "Restore last working version" offers to bring it back (after a confirmation).
  - **Menus and dialogs.** `app/menu.ts` (Tools, Save; keyboard and click-outside handling, kept on screen) and `app/dialogs.ts` (a yes/no question and the welcome note, both on the browser's `<dialog>`). The welcome note opens once, remembered in local storage.
  - **Preview controls.** The zoom bar (minus, plus, percentage, Fit; 25% to 200%) keeps the centre of the view steady; Ctrl or Cmd + scroll zooms too. Dragging with the left mouse button pans a page that is larger than the pane; for this the preview iframe ignores the mouse, so text in the preview cannot be selected.
  - **Small screens.** Up to 900 px only one pane shows at a time, switched with Edit and Preview tabs. The Edit tab carries a red problem count, buttons are at least 40 px tall, and text boxes are 16 px so iOS does not zoom on focus.
  - `app/locate.ts` maps an error path such as `experience[0].bullets[2]` to a place in the JSON text, so problems can be clicked.
- A test fails if a pure file imports a `node:` module. Future UI and API code import the pure core only.

## Page budget

The page is a fixed box: 794 x 1123 px, padding 40px top and bottom. `estimateHeight()` returns `{ total, limit, parts }`:

- Text width comes from `metrics.ts` (Inter glyph widths in em, measured on Windows). Unknown characters use 0.62em. `schema.ts` multiplies every width by 1.02 (`TEXT_SAFETY`), because Chromium on Linux renders the same text up to 1.5% wider.
- Lines come from a greedy word wrap (`lineCount`), the same way a browser breaks plain text, with 1px safety.
- Section heights use the CSS values: body line 19.5px, section heading 21.8px, gap between sections 14px, role header 19px (13.5px x 1.4 = 18.9, Chrome rounds it up), bullets 2px apart, header block 98.5px (plus 20px for each extra row the contact line wraps to).
- `limit = 1123 - 20 = 1103`. The build fails above the limit.
- Fields that must stay on one line (name, title, role header, skill label) are checked by width in the schema, so the estimate can assume one line for them.
- Backstop: the HTML shows a red banner on screen if `scrollHeight > clientHeight`.

## How to recalibrate after a template change

1. Run `npm run calibrate`. It renders the example and four generated near-maximum resumes in Chromium and fails if the estimate is lower than the real height. If it passes, you are done.
2. If it fails, find the part that is off. In Chromium, set `#page` height to `auto` and read `offsetHeight`. Compare each section (`header`, each `section`, `.bottom`) with the matching part in `estimateHeight().parts`.
3. Fix the constants in `schema.ts` until the estimate is equal to or slightly above the real height.
4. If fonts or font sizes changed, re-measure glyph widths into `metrics.ts` (measure each character with a canvas at 100px, divide by 100).

Calibration results (Chrome with the embedded Inter font, 2026-12-15):

- Windows: the estimate is within 0.3 px of the real height, apart from the 2% width margin, which makes it up to one line (19.7 px) too high when a line is close to full. The example is estimated at 925 px and measures 905 px.
- Linux (CI): before the margin, one generated resume rendered 19.3 px taller than estimated (text up to 1.5% wider than the Windows measurements). With the margin, `npm run calibrate` passes on both.
- `npm run calibrate` runs in CI. If it fails, it prints the per-section difference and the real-to-estimated text width ratio.

## Extension points

- **Templates**: today one template lives in `render.ts`. Later, move each template to `src/templates/<name>.ts` with its own CSS and its own budget constants, chosen by an optional `template` field.
- **New sections**: add to the schema, add rendering, add to `estimateHeight()`, add tests for limits.
- **Schema file**: `npm run schema` regenerates `schema/resume.schema.json`. It cannot express date order or the page budget.
- **API (V4)**: wrap `parseResume`, `renderResume` and the PDF function. Return the same error strings as the CLI.
