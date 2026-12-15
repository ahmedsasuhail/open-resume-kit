# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

open-resume-kit turns one JSON file into one validated, one-page A4 resume (HTML now, PDF later). It only **validates and renders**. It never writes or tailors content. Content comes from the owner or the chat assistant, as JSON.

## Where to look

- Status and next phases: `ROADMAP.md`. V1 build history: `docs/V1-PLAN.md`
- How the page budget and the pure core work, and how to recalibrate: `docs/ARCHITECTURE.md`
- Template design tokens: `docs/DESIGN.md` (reference PNG and rendered HTML in `design/`)
- Example data (fictional, committed): `data/resume.example.json`
- Brand: `docs/BRAND.md`, files in `assets/brand/`. Do not edit or recolour the logo files.
- Rules for writing resume JSON: `docs/CONTENT-GUIDELINES.md`
- Why things are the way they are: `docs/DECISIONS.md`
- License: `LICENSE` (PolyForm Noncommercial 1.0.0). Personal and noncommercial use only. Do not change it or add code under another license.

## Commands

- `npm install` (Node 22, see `.nvmrc`)
- `npm run build`: read `data/resume.json`, validate, write `dist/resume.html`, print page fill. Custom paths: `npm run build -- <input.json> <output.html>`
- `npm test`. One file: `npx tsx --test src/schema.test.ts`
- `npm run pdf`: validate, then write `out/resume.pdf` with Chromium. Fails if the PDF is not exactly one page. Needs `npx playwright install chromium` once.
- `npm run calibrate`: compare the page estimate with real Chromium. Run after any template CSS change.
- `npm run dev`: local editor at http://127.0.0.1:5173 (Form and JSON views, live preview, validation, page-fill meter). `npm run build:app` bundles it.
- `npm run typecheck`
- `npm run schema`: write `schema/resume.schema.json`
- `npm run format` / `npm run format:check`
- `npm run check`: typecheck + test + format:check. Run before every commit.

## Hard rules

1. `src/schema.ts`, `src/metrics.ts`, `src/render.ts` and `src/format.ts` stay **pure** (the browser app in `app/` imports them): no `node:` imports. Node-only code goes in `*.node.ts` files and `build.ts`.
2. The Zod schema is the single source of truth. Do not duplicate rules elsewhere.
3. **One page only.** Never weaken a limit or the page check to make data pass. Ask the owner first.
4. **No personal data in git.** Real data lives only in the ignored `data/resume.json` and `data/jobs/`. Do not read those files unless asked, and never copy their content into commits, docs, tests or issues.
5. Template CSS and the budget constants in `schema.ts` are coupled. Changing CSS means recheck the constants (and `metrics.ts` if fonts change). Update `docs/DESIGN.md` in the same commit.
6. `FORBIDDEN` in `schema.ts` is built with `new RegExp("...")` and escaped `\\uXXXX` strings on purpose. Do not turn it into a regex literal with raw characters (U+2028 breaks the source).
7. Ask before adding dependencies, and before changing any validation limit.
8. Work on a feature branch, never commit straight to `main`. Pushing feature branches is allowed. Never force-push, never merge to `main`, and never change the remote or repo visibility without the owner's say-so. GitHub Pages is enabled (owner's decision, D15). Deploys are manual: the owner runs the "Deploy editor to GitHub Pages" workflow from the Actions tab. Never run it yourself. Show the owner a short summary and test steps before each commit. After pushing a branch, open a pull request right away (`gh pr create`, base `main`) with a short summary and test steps.

## Working style

- Plain, readable TypeScript. No clever abstractions.
- Small commits in Conventional Commits style (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `ci:`, `test:`, `style:`).
- Keep this file, `ROADMAP.md` and `docs/DECISIONS.md` current as work changes them.
- The owner's English is a second language. Reports: short sentences, plain words, **bold** key terms.
- Definition of done for any change: `npm run check` passes, `npm run build` works with the example data, docs updated, no personal data added.

## Status

Phase: V1 and V2 are merged. V3 (local UI) is in progress. Open item: the owner verifies `npm run build` on their real data. Later phases (API/MCP, Pages demo, per-job workflow) are in `ROADMAP.md`. `docs/V1-PLAN.md` is the history of the V1 steps.
