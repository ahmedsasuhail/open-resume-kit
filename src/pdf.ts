// Node only. CLI: read a resume JSON file, validate it, and write a one-page A4 PDF with Chromium.
//
//   npm run pdf                          data/resume.json -> out/resume.pdf
//   npm run pdf -- in.json out.pdf       custom paths
//
// Exit codes: 0 ok, 1 invalid data or the PDF is not exactly one page, 2 the file could not be read.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright";
import { loadFontCss } from "./fonts.node.ts";
import { countPdfPages } from "./pdf-pages.ts";
import { renderResume } from "./render";
import { parseResume } from "./schema";

const DEFAULT_INPUT = "data/resume.json";
const DEFAULT_OUTPUT = "out/resume.pdf";

function fail(code: number, ...lines: string[]): never {
  for (const line of lines) console.error(line);
  process.exit(code);
}

const [inputArg, outputArg] = process.argv.slice(2);
const input = inputArg ?? DEFAULT_INPUT;
const output = outputArg ?? DEFAULT_OUTPUT;

if (!existsSync(input)) {
  fail(
    2,
    `Cannot find ${input}.`,
    ...(inputArg === undefined
      ? [`Copy the example and edit it:`, `  cp data/resume.example.json ${DEFAULT_INPUT}`]
      : []),
  );
}

let raw: unknown;
try {
  raw = JSON.parse(readFileSync(input, "utf8"));
} catch (error) {
  fail(2, `Cannot read ${input} as JSON: ${error instanceof Error ? error.message : String(error)}`);
}

const result = parseResume(raw);
if (!result.ok) {
  console.error(`${input} is not valid. Nothing was written. ${result.errors.length} problem(s):`);
  for (const message of result.errors) console.error(`  - ${message}`);
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(renderResume(result.data, { fontCss: loadFontCss() }), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
  const pages = countPdfPages(pdf);
  if (pages !== 1) {
    fail(1, `The PDF has ${pages} pages, not 1. Nothing was written. Shorten the content in ${input}.`);
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, pdf);
  console.log(`Wrote ${output} (1 page)`);
} finally {
  await browser.close();
}
