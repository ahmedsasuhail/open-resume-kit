# Decisions

Short log. Add new entries at the bottom. Format: number, date, decision, reason.

- **D1, 2026-12-15, JSON in, validate and render only.** The tool never writes or tailors content. Reason: keeps the tool small and testable; content is produced by the owner or the chat assistant.
- **D2, 2026-12-15, One template, A4, strictly one page.** Reason: simple, ATS-friendly (single column, real text), predictable.
- **D3, 2026-12-15, Zod schema is the single source of truth.** Types, validation, JSON Schema and (later) the UI and API all use it.
- **D4, 2026-12-15, Page fit is estimated from measured font widths, with a browser banner as backstop.** Reason: fail early at build time without needing a browser; the banner catches any drift.
- **D5, 2026-12-15, Inter font embedded as base64.** Reason: same layout offline and in any browser; needed for exact measurements.
- **D6, 2026-12-15, Real data is gitignored; only an example file is committed.** Reason: a resume contains phone and email. Update 2026-12-15: the example file is now fully fictional (Jordan Rivera), so the repo is safe to make public later.
- **D7, 2026-12-15, No GitHub Pages in V1.** Pages sites are public even from private repos on most plans. A demo comes in V5 with fictional data only.
- **D8, 2026-12-15, Name: open-resume-kit.** Short, neutral, room to grow (UI, API).
- **D9, 2026-12-15, V1 has no UI, no PDF, no API.** Order: verify locally, then PDF (V2), then UI (V3), then API/MCP (V4).
- **D10, 2026-12-15, License: PolyForm Noncommercial 1.0.0.** People may use, change and share the code for their own and other noncommercial purposes, and must keep the license and copyright notice. Business use needs separate permission from the owner. Reason: matches the goal "free for personal use, not for business, nobody claims ownership". Note: this is a source-available license, not an OSI "open source" license.
- **D11, 2026-12-15, The starter code was rebuilt from the docs and the design file.** There was no starter zip. Glyph widths were re-measured in Chrome from the embedded Inter files, and the page estimate was checked against Chrome (see `docs/ARCHITECTURE.md`). Limits chosen: name 40, title 70, location 50, summary 40 to 300, bullet 8 to 170, 1 to 6 bullets per role, 1 to 6 roles, 1 to 6 skill rows with 1 to 12 items, 1 to 4 certifications, 1 to 2 education entries. Certifications and education are required for now (optional sections are on the roadmap).
- **D12, 2026-12-15, PDF export uses Playwright with Chromium (dev dependency).** Same engine as the browser page, so the PDF matches the HTML and the page estimate. CI installs Chromium and runs `npm run calibrate` and `npm run pdf`. Playwright is a devDependency because only the Node CLI uses it; the pure core stays browser-free.
- **D13, 2026-12-15, Text widths are padded by 2% in the page estimate.** CI (Linux Chromium) showed text up to 1.5% wider than the Windows glyph measurements, which let a resume pass validation but spill past the limit. The estimate must never be lower than the real height. Cost: some resumes within about one line of the limit are now rejected.
