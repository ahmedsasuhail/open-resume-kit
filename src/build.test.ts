import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "open-resume-kit-"));
after(() => rmSync(dir, { recursive: true, force: true }));

function build(...args: string[]) {
  const result = spawnSync(process.execPath, ["--import", "tsx", "src/build.ts", ...args], { encoding: "utf8" });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

describe("build CLI", () => {
  it("writes an HTML file and prints the page fill for valid data", () => {
    const output = join(dir, "ok.html");
    const result = build("data/resume.example.json", output);
    assert.equal(result.code, 0, result.err);
    assert.match(result.out, /Page fill: \d+ of 1103 px \(\d+%\)/);
    assert.ok(readFileSync(output, "utf8").includes("<title>Jordan Rivera - Resume</title>"));
  });

  it("prints every problem and writes nothing for invalid data", () => {
    const input = join(dir, "bad.json");
    const output = join(dir, "bad.html");
    const data = JSON.parse(readFileSync("data/resume.example.json", "utf8"));
    data.basics.email = "nope";
    data.summary = "too short";
    writeFileSync(input, JSON.stringify(data));
    const result = build(input, output);
    assert.equal(result.code, 1);
    assert.match(result.err, /basics\.email/);
    assert.match(result.err, /summary/);
    assert.ok(!existsSync(output), "no output file should be written");
  });

  it("exits with 2 when the input file is missing", () => {
    const result = build(join(dir, "missing.json"), join(dir, "x.html"));
    assert.equal(result.code, 2);
    assert.match(result.err, /Cannot find/);
  });

  it("exits with 2 when the input is not JSON", () => {
    const input = join(dir, "broken.json");
    writeFileSync(input, "{ not json");
    const result = build(input, join(dir, "y.html"));
    assert.equal(result.code, 2);
    assert.match(result.err, /as JSON/);
  });
});
