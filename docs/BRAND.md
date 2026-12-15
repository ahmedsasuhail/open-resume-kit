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

| Name        | Hex       | Use                                                 |
| ----------- | --------- | --------------------------------------------------- |
| Navy        | `#1F3A5F` | Logo tile, top bar, and the resume accent colour    |
| Green       | `#2E9E6B` | Check badge, "Resume" in the name on light surfaces |
| Light green | `#5FD39B` | "Resume" in the name on navy                        |
| Page white  | `#FFFFFF` | The page in the mark                                |
| Fold        | `#C9D3E0` | The folded corner                                   |
| Lines       | `#9AA9BC` | Text lines in the mark                              |

The navy is the same as the resume template's accent colour on purpose (see `docs/DESIGN.md`).

## Rules

- Use the files as they are. Do not recolour, stretch, rotate or add effects.
- On navy, use `logo-horizontal-dark.svg`. On white or light grey, use `logo-horizontal.svg`.
- Use `favicon.svg`, not the full mark, below 32 px.
- The name text in the horizontal logos uses Inter. Browsers show an SVG used as an image with a fallback font if Inter is not installed, so the editor writes its name as live text next to `logo-mark.svg` instead.
