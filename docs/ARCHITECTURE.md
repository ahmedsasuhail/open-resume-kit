# Architecture

## Data flow

JSON file -> `parseResume()` (Zod schema, text rules, date rules, page budget) -> `renderResume(resume, { fontCss })` -> HTML string -> file (`build.ts`). `pdf.ts` adds HTML -> PDF with Playwright (A4, print backgrounds, fails unless the PDF has exactly one page).

## Pure core and Node shell

- **Pure core** (no `node:` imports, runs in Node and in a browser): `src/schema.ts`, `src/metrics.ts`, `src/render.ts`, `src/format.ts`.
- **Node shell**: `src/build.ts` (CLI, file IO), `src/fonts.node.ts` (reads woff2 files and returns `@font-face` CSS), `src/generate-schema.ts` (writes the JSON Schema), `src/pdf.ts` (HTML to PDF with Playwright and Chromium), `src/pdf-pages.ts` (counts PDF pages), `src/calibrate.ts` (estimate vs real Chromium).
- **Browser app** (`app/`, built with Vite, local only): `app/main.ts` imports the pure core (`parseResume`, `estimateHeight`, `renderResume`) and nothing from Node. Fonts are served as files by Vite instead of base64. The preview is an iframe with `srcdoc`, scaled to fit. Checks and the page-fill meter run on every keystroke (about a millisecond). The iframe reloads only 150 ms after the last keystroke, and only if the generated HTML changed. On screens up to 900 px wide only one pane shows at a time, switched with Edit and Preview tabs. The Edit tab carries a red problem count, buttons are at least 40 px tall, the editor text is 16 px so iOS does not zoom on focus, and a zoom bar over the preview (minus, plus, percentage, Fit; 25% to 200%) changes its size while keeping the centre of the view steady. Dragging with the left mouse button pans the page when it is larger than the pane (touch screens already scroll by dragging). For this the preview iframe ignores the mouse (`pointer-events: none`), so text in the preview cannot be selected. Word wrap is on by default. With wrap on, one JSON line can take several screen rows, so `drawGutter` in `app/main.ts` lays the same text out in a hidden copy of the editor (`#mirror`) and sizes each line-number row to its wrapped height; the same measurements place the cursor when a problem is clicked. Two editing modes share one source of data, the JSON text. **Edit fields** (`app/fields.ts`) is a form built by hand from the data. While you type it only writes into the data, so the cursor never jumps; it builds the form again only when the shape changes (add, remove, move, load). Every change rewrites the JSON text and runs the same checks. Character counters, item limits and year ranges are read from the Zod schema through its JSON Schema (`app/limits.ts`), so no limit is written twice. Every field has the same shape (a label row with the counter and buttons on the right, then the input, then any problem) so rows stay lined up. Problems are placed under their field, or under the nearest card that exists (`app/paths.ts`). They are worded in plain language by `app/messages.ts`, which turns the schema's rule-style messages into sentences that say what to do (the schema's own messages stay short and exact for the command line and tests). Whole-page problems such as "too tall" show as a banner at the top with steps to fix it. To avoid a wall of red, a field's problem is shown only after you leave it, except for limits and bad characters, which show at once; and the empty fields of a just-added item stay quiet until you type in them or press "Show first problem". An emptied optional field is removed from the JSON. **Edit as JSON** is the text editor. The form needs valid JSON; if the text has a syntax error, the switch is refused with a notice. `app/locate.ts` maps an error path such as `experience[0].bullets[2]` to a place in the JSON text, so problems can be clicked.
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
