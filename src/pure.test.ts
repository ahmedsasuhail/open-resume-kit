import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

// These files must also run in a browser later, so they must not use Node.
const PURE_FILES = ["src/schema.ts", "src/metrics.ts", "src/render.ts", "src/format.ts"];

describe("pure core", () => {
  for (const file of PURE_FILES) {
    it(`${file} does not import a node: module`, () => {
      const source = readFileSync(file, "utf8");
      const imports = source
        .split("\n")
        .filter((line) => /^\s*(import|export)\b.*\bfrom\b/.test(line) || /\brequire\(/.test(line));
      const bad = imports.filter((line) => line.includes("node:"));
      assert.deepEqual(bad, [], `${file} imports a Node module`);
    });

    it(`${file} does not use process, fs or path`, () => {
      const source = readFileSync(file, "utf8");
      assert.ok(!/\bprocess\./.test(source), "uses process");
      assert.ok(!/from ["'](fs|path)["']/.test(source), "imports fs or path");
    });
  }
});
