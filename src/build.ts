// Node only. CLI: read a resume JSON file, validate it, write one HTML page.
//
//   npm run build                          data/resume.json -> dist/resume.html
//   npm run build -- in.json out.html      custom paths
//
// Exit codes: 0 ok, 1 the data is invalid (nothing is written), 2 the file could not be read.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { loadFontCss } from "./fonts.node.ts";
import { renderResume } from "./render";
import { estimateHeight, parseResume } from "./schema";

const DEFAULT_INPUT = "data/resume.json";
const EXAMPLE_INPUT = "data/resume.example.json";
const DEFAULT_OUTPUT = "dist/resume.html";

function fail(code: number, ...lines: string[]): never {
  for (const line of lines) console.error(line);
  process.exit(code);
}

const [inputArg, outputArg] = process.argv.slice(2);
const input = inputArg ?? DEFAULT_INPUT;
const output = outputArg ?? DEFAULT_OUTPUT;

if (!existsSync(input)) {
  if (inputArg === undefined) {
    fail(
      2,
      `Cannot find ${input}.`,
      `Copy the example and edit it with your own data:`,
      `  cp ${EXAMPLE_INPUT} ${DEFAULT_INPUT}`,
    );
  }
  fail(2, `Cannot find ${input}.`);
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

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, renderResume(result.data, { fontCss: loadFontCss() }), "utf8");

const estimate = estimateHeight(result.data);
console.log(`Wrote ${output}`);
console.log(`Page fill: ${Math.round(estimate.total)} of ${estimate.limit} px (${Math.round(estimate.fill * 100)}%)`);
