import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { renderResume } from "./render";
import type { Resume } from "./schema";

const example: Resume = JSON.parse(readFileSync("data/resume.example.json", "utf8"));
const fontCss = "/* test fonts */";

describe("renderResume", () => {
  const html = renderResume(example, { fontCss });

  it("returns a full HTML page with the name in the title", () => {
    assert.ok(html.startsWith("<!doctype html>"));
    assert.ok(html.includes("<title>Jordan Rivera - Resume</title>"));
  });

  it("uses the font CSS it is given", () => {
    assert.ok(html.includes(fontCss));
  });

  it("renders every section in order", () => {
    const order = ["Summary", "Experience", "Skills", "Certifications", "Education"].map((h) =>
      html.indexOf(`<h2>${h}</h2>`),
    );
    assert.ok(
      order.every((i) => i > 0),
      "every heading should be present",
    );
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      order,
    );
  });

  it("renders dates and the contact line", () => {
    assert.ok(html.includes("Mar 2022 – Present"));
    assert.ok(html.includes("linkedin.com/in/jordan-rivera-example"));
    assert.ok(!html.includes("https://www.linkedin.com"), "the link is shown without https://www.");
  });

  it("includes the overflow warning banner", () => {
    assert.ok(html.includes('id="warn"'));
    assert.ok(html.includes("scrollHeight"));
  });

  it("escapes HTML in the data", () => {
    const data: Resume = structuredClone(example);
    data.basics.name = "A & B <script>alert(1)</script>";
    const out = renderResume(data, { fontCss });
    assert.ok(!out.includes("<script>alert(1)</script>"));
    assert.ok(out.includes("A &amp; B &lt;script&gt;"));
  });
});
