# Brand

Name: **Open Resume Kit** (repository and package: `open-resume-kit`).

Logo: a white resume page with a green check badge, on a navy rounded square.

## Files (`assets/brand/`)

| File                       | Use                                                         |
| -------------------------- | ----------------------------------------------------------- |
| `logo-mark.svg`            | Square mark. App icon, avatars, the editor's top bar.       |
| `logo-horizontal.svg`      | Mark plus name, for light backgrounds (README).             |
| `logo-horizontal-dark.svg` | Mark plus name, for dark backgrounds (README in dark mode). |
| `favicon.svg`              | Simplified mark for 16 to 32 px. The editor's browser tab.  |

The SVG files are the source. The editor serves them from the site root (`vite.config.ts` sets `publicDir` to this folder).

## Colours

| Name        | Hex       | Use                                                                |
| ----------- | --------- | ------------------------------------------------------------------ |
| Navy        | `#1F3A5F` | Logo tile, primary buttons, headings, and the resume accent colour |
| Green       | `#2E9E6B` | Check badge, "Resume" in the name on light surfaces                |
| Light green | `#5FD39B` | "Resume" in the name on navy (the dark logo)                       |
| Page white  | `#FFFFFF` | The page in the mark                                               |
| Fold        | `#C9D3E0` | The folded corner                                                  |
| Lines       | `#9AA9BC` | Text lines in the mark                                             |

The navy is the same as the resume template's accent colour on purpose (see `docs/DESIGN.md`).

## App palette (the editor)

The editor uses a light interface so the navy logo tile stands out. Surfaces are white on a cool grey, navy is the main colour, green is the accent and red is only for problems. The values live in `:root` in `app/style.css`.

| Role                       | Hex                               | Use                                                    |
| -------------------------- | --------------------------------- | ------------------------------------------------------ |
| Brand navy                 | `#1F3A5F`                         | Primary button, focus, headings, active tab text       |
| Brand navy, hover          | `#2B4C7A`                         | Primary button on hover                                |
| Navy tint                  | `#E8EEF6`                         | Hover and selected backgrounds                         |
| Accent green               | `#2E9E6B`                         | Page-fill meter, success                               |
| Success text               | `#1F7A4D`                         | "Resume" in the name, "Valid" chip (readable on white) |
| Ink                        | `#1B2430`                         | Body text                                              |
| Muted                      | `#667085`                         | Hints, counters, secondary text                        |
| Line                       | `#DDE2E9`                         | Borders and dividers                                   |
| Canvas                     | `#F1F4F9`                         | Page background behind the panes                       |
| Problem red                | `#B42318`                         | Problems only: borders, messages, the red count        |
| JSON key / string / number | `#0B5394` / `#137333` / `#B45309` | Code colours in the JSON view                          |

Body text, labels, buttons and problem messages keep at least a 4.5:1 contrast ratio. Placeholders and line numbers are deliberately lighter, because they are hints, not content.

## Rules

- Use the files as they are. Do not recolour, stretch, rotate or add effects.
- On navy, use `logo-horizontal-dark.svg`. On white or light grey, use `logo-horizontal.svg`.
- Use `favicon.svg`, not the full mark, below 32 px.
- The name text in the horizontal logos uses Inter. Browsers show an SVG used as an image with a fallback font if Inter is not installed, so the editor writes its name as live text next to `logo-mark.svg` instead.
