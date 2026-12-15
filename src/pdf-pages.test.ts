import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countPdfPages } from "./pdf-pages";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("countPdfPages", () => {
  it("counts page objects and ignores the page tree", () => {
    const pdf = bytes("<< /Type /Pages /Count 2 >> << /Type /Page /Parent 1 0 R >> << /Type/Page /Parent 1 0 R >>");
    assert.equal(countPdfPages(pdf), 2);
  });

  it("returns 0 when there are no pages", () => {
    assert.equal(countPdfPages(bytes("not a pdf")), 0);
  });
});
