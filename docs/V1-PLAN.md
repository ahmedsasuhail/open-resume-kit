# V1 plan and build steps

Goal: a working local tool and a clean repo. No UI, no PDF, no API, no GitHub Pages. Longer plan: `ROADMAP.md`.

## Before V1 starts (setup phase, done with the owner)

1. Claude setup files reviewed by the owner (this folder).
2. Owner unzips the starter (`resume-builder.zip`) so `package.json` and `src/` sit at the repo top.
3. `git init`, branch `main`, first commit = **setup files only** (docs, config, example data, design reference). Create the private GitHub repo and link it **only after the owner approves**. The starter code comes in step 1 below.
4. The starter may bring its own `data/resume.json` with real work history. `.gitignore` keeps it out of git. Never stage it.

## Build steps (do in order, one commit each, run `npm run check` before each commit)

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Done when                                                | Commit                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | **Verify starter**: `npm install`, `typecheck`, `test`, `build`. Note Node version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | All pass. Path of `dist/resume.html` given to the owner. | `chore: import starter project`                                                    |
| 2   | **Rename** (a starting `package.json` with the name, description, license, `private`, repository and `engines` already exists; when the starter arrives, merge its `scripts`, `dependencies` and `devDependencies` into it and keep these fields, then regenerate `package-lock.json` with `npm install`) to `open-resume-kit` (`package.json` name and description, README title) and add `"license": "PolyForm-Noncommercial-1.0.0"`. HTML `<title>` stays `<name> - Resume`.                                                                     | Name changed everywhere.                                 | `chore: rename project to open-resume-kit`                                         |
| 3   | **Protect data**: `data/resume.example.json` already exists (fictional Jordan Rivera data, replaces the starter's real-history file). Remove the starter's `data/resume.json` from the project (it is ignored, never committed) and make sure the schema accepts the example (end `"Present"`, education years as numbers); if it does not, report it, do not weaken validation. `build` reads `data/resume.json` by default and prints a clear message if it is missing. Tests read the example. Optional input and output arguments keep working. | Real file is ignored, example is committed.              | `feat: protect personal data with example file and gitignore`                      |
| 4   | **Pure core**: no `node:` imports in `schema.ts`, `metrics.ts`, `render.ts`. `renderResume(resume, { fontCss })`. New `src/fonts.node.ts` with `loadFontCss()`. Add a test that fails on `node:` imports in the pure files.                                                                                                                                                                                                                                                                                                                         | Tests pass, output HTML unchanged.                       | `refactor: make schema and render pure, add node-only font loader`                 |
| 5   | **JSON Schema**: `npm run schema` writes `schema/resume.schema.json` (`z.toJSONSchema(..., { io: "input" })`). Commit the file.                                                                                                                                                                                                                                                                                                                                                                                                                     | File generated and committed.                            | `feat: generate JSON Schema`                                                       |
| 6   | **Tooling**: `.nvmrc` (22), `engines`, `.editorconfig`, Prettier (approved), scripts `format`, `format:check`, `check`. Add `design` to `.prettierignore` (generated reference files). Run `npm run format` once.                                                                                                                                                                                                                                                                                                                                   | `npm run check` passes.                                  | `chore: add node version, editorconfig and prettier`, then `style: apply prettier` |
| 7   | **CI**: `.github/workflows/ci.yml` (typecheck, test, format:check, build with example data). No deploy job.                                                                                                                                                                                                                                                                                                                                                                                                                                         | File exists.                                             | `ci: add check workflow`                                                           |
| 8   | **Docs**: replace the starter `README.md` (content in the appendix). Fix any command that does not match reality and report it. Update `CLAUDE.md`, `ROADMAP.md`, `docs/DECISIONS.md`.                                                                                                                                                                                                                                                                                                                                                              | Docs match the code.                                     | `docs: add README and update project docs`                                         |
| 9   | **Report and stop** (format below).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Owner verifies.                                          | none                                                                               |

Files for steps 6 to 8 are given verbatim in the appendix at the end of this file.

## Rules during V1

- Do not change template CSS. If it must change, recheck the budget constants first (`docs/ARCHITECTURE.md`).
- Ask before adding any dependency V1 does not need, and before changing any validation limit or the one-page rule.
- Never weaken validation to make something pass.
- No real personal data in any committed file. No remote, push or GitHub Pages until the owner says so.

## Definition of done

- `npm run check` passes. `npm run build` works with `data/resume.example.json` copied to `data/resume.json`.
- `git status` clean. `git ls-files` has no `data/resume.json`, no `dist/`, no `*.pdf`.
- All planned commits exist. No remote configured, nothing pushed.

## Report format (then stop)

1. **What changed**
2. **Results**: Node version, test count and result, page fill of the example data
3. **How I run it**: exact commands
4. **Differences from the plan**, and why
5. **Open questions**
6. **GitHub steps for later** (do not run): `gh auth login`, then `gh repo create open-resume-kit --private --source=. --remote=origin --push`. Owner checks on GitHub: repository **private**, default branch `main`, **Pages off**, "Automatically delete head branches" on.

## Appendix: files to create in V1 (verbatim)

Write each file exactly as shown. Fix any command that does not match what was built, and say so in the report.

### `.prettierrc.json`

```
{
  "printWidth": 120,
  "singleQuote": false,
  "trailingComma": "all"
}
```

### `.prettierignore`

```
node_modules
dist
out
package-lock.json
schema/resume.schema.json
src/metrics.ts
design
```

### `.editorconfig`

```
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

### `.nvmrc`

```
22
```

### `.github/workflows/ci.yml`

```
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run format:check
      - name: Build with the example data
        run: |
          cp data/resume.example.json data/resume.json
          npm run build
```

### `README.md`

```markdown
# open-resume-kit

Your resume, exactly one page, every time. One JSON file in, a clean A4 resume out. One template. No server, no UI (yet).

## Quick start

    npm install
    cp data/resume.example.json data/resume.json    # then edit with your real data
    npm run build
    # open dist/resume.html in a browser

To print to PDF for now: open `dist/resume.html`, print, destination "Save as PDF", paper A4, margins None. A PDF export command is planned (see `ROADMAP.md`).

## Your data

- `data/resume.json` is your real file. It is **gitignored** and never committed.
- `data/resume.example.json` is the sample and the format reference.
- `schema/resume.schema.json` is the JSON Schema (useful for editors and for the chat assistant).

## What gets checked

- Unknown keys are rejected. LinkedIn and GitHub links are optional and must be https links on those sites.
- Length limit on every field. No emoji, hidden characters, `<` or `>`, and no word longer than 40 characters.
- Dates are `YYYY-MM`. End is not before start. Roles are newest first.
- **One page:** the height is estimated from real font widths. If the content is too tall, the build fails and says by how many pixels.
- On screen, the HTML shows a red banner if the real page overflows.

If anything is wrong, the build prints every problem and writes nothing.

## Scripts

`build`, `test`, `typecheck`, `schema`, `format`, `format:check`, `check`. Details in `CLAUDE.md`.

## Privacy

Resume files contain a phone number and email. Output files in `dist/`, `out/` and any `.pdf` are gitignored. Before making this repository public, replace the sample data with fictional data (see decision D6 in `docs/DECISIONS.md`).

## Docs

`CLAUDE.md` (rules and commands) | `ROADMAP.md` (plan) | `docs/ARCHITECTURE.md` | `docs/CONTENT-GUIDELINES.md` | `docs/DECISIONS.md`
```
