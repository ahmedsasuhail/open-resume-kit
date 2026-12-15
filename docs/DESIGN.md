# Template design

The template is **code first**. `src/render.ts` (HTML and CSS) is the source of truth. The files in `design/` are a reference snapshot, made on 2026-12-15.

## Files

- `design/resume-template.png`: picture of the template built from `data/resume.example.json` (A4, 794 x 1123 px). Fictional person (Jordan Rivera).
- `design/resume-template.example.html`: the full rendered page for the same example data. Open it in a browser. Reference only, do not edit by hand.

## Design tokens (must match `src/render.ts`)

| Item                      | Value                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------- |
| Page                      | A4, 794 x 1123 px, padding 40px top/bottom, 48px left/right                            |
| Font                      | Inter 400, 500, 600, 700 (embedded). Fallback: system-ui                               |
| Body text                 | 13px, line height 1.5, colour `#1B2430`                                                |
| Accent colour             | `#1F3A5F`                                                                              |
| Name (h1)                 | 30px, weight 700, letter spacing -0.5px                                                |
| Job title line            | 14px, weight 500, accent colour                                                        |
| Contact line              | 12px, `#4A5568`, items 16px apart                                                      |
| Header rule               | 2px, accent colour                                                                     |
| Section heading           | 12px, weight 700, uppercase, letter spacing 1.4px, accent colour, 1px rule `#D5DAE1`   |
| Gap between sections      | 14px                                                                                   |
| Role title                | 13.5px, weight 600. Company and location: weight 400, `#4A5568`                        |
| Dates                     | 12px, `#5A6472`, right aligned                                                         |
| Bullets                   | disc, marker `#6B7684`, indent 16px, 2px between bullets                               |
| Skills                    | label column 150px (weight 600), 12px gap, then values                                 |
| Bottom row                | grid 2fr (Certifications) and 1fr (Education), 32px gap                                |
| Certification description | 12px, `#5A6472`                                                                        |
| Roles                     | 4px extra gap between roles, 3px between role header and bullets                       |
| Screen only               | grey page background `#E9ECF1`, page shadow, red overflow banner. Hidden when printing |

## Layout order

Header (name, title, contact) > Summary > Experience > Skills > Certifications and Education side by side.

## Known differences between the design file and the code

- GitHub and LinkedIn are optional in the code. The design shows LinkedIn only.

## Changing the template

1. Change the CSS in `src/render.ts`.
2. Recheck the page budget constants in `src/schema.ts` (see `docs/ARCHITECTURE.md`, "How to recalibrate").
3. Rebuild the PNG and update the table above in the same commit.
