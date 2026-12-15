// Node only. Reads the Inter font files and returns `@font-face` CSS with the fonts embedded as base64.
// Keep this out of the pure core (schema.ts, metrics.ts, render.ts, format.ts).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const WEIGHTS = [400, 500, 600, 700] as const;

function fontFile(weight: number): string {
  return fileURLToPath(
    new URL(`../node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`, import.meta.url),
  );
}

/** `@font-face` rules for Inter 400, 500, 600 and 700, with the font data embedded. */
export function loadFontCss(): string {
  return WEIGHTS.map((weight) => {
    const base64 = readFileSync(fontFile(weight)).toString("base64");
    return `@font-face{font-family:"Inter";font-weight:${weight};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${base64}) format("woff2")}`;
  }).join("\n");
}
