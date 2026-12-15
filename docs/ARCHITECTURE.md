# Architecture

## Data flow
JSON file -> `parseResume()` (Zod schema, text rules, date rules, page budget) -> `renderResume(resume, { fontCss })` -> HTML string -> file (`build.ts`). V2 adds HTML -> PDF with Playwright.

## Pure core and Node shell
- **Pure core** (no `node:` imports, runs in Node and in a browser): `src/schema.ts`, `src/metrics.ts`, `src/render.ts`.
- **Node shell**: `src/build.ts` (CLI, file IO), `src/fonts.node.ts` (reads woff2 files and returns `@font-face` CSS).
- A test fails if a pure file imports a `node:` module. Future UI and API code import the pure core only.

## Page budget
The page is a fixed box: 794 x 1123 px, padding 40px top and bottom. `estimateHeight()` returns `{ total, limit, parts }`:
- Text width comes from `metrics.ts` (Inter glyph widths in em). Unknown characters use 0.62em.
- Lines come from a greedy word wrap (`lineCount`), the same way a browser breaks plain text, with 1px safety.
- Section heights use the CSS values: body line 19.5px, section heading 21.8px, gap between sections 14px, role header 18.9px, bullets 2px apart, header block 98.5px (plus 18px if the contact line wraps).
- `limit = 1123 - 20`. The build fails above the limit.
- Backstop: the HTML shows a red banner on screen if `scrollHeight > clientHeight`.

## How to recalibrate after a template change
1. Build with the example data and with a near-maximum data file.
2. In Chromium, set `#page` height to `auto` and read `offsetHeight`. Compare each section (`header`, each `section`, `.bottom`) with the matching part in `estimateHeight().parts`.
3. Fix the constants in `schema.ts` until the estimate is equal to or slightly above the real height.
4. If fonts or font sizes changed, re-measure glyph widths into `metrics.ts` (measure each character with a canvas at 100px, divide by 100).
Starter results for reference: sample 997 estimated vs 998 real; near-maximum 1103 estimated vs 1084 real.

## Extension points
- **Templates**: today one template lives in `render.ts`. Later, move each template to `src/templates/<name>.ts` with its own CSS and its own budget constants, chosen by an optional `template` field.
- **New sections**: add to the schema, add rendering, add to `estimateHeight()`, add tests for limits.
- **Schema file**: `npm run schema` regenerates `schema/resume.schema.json`. It cannot express date order or the page budget.
- **API (V4)**: wrap `parseResume`, `renderResume` and the PDF function. Return the same error strings as the CLI.
