import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { highlightJson } from "./highlight";

/** The text without the tags, with the entities turned back. It must equal the input. */
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

describe("highlightJson", () => {
  it("colours keys, strings, numbers, literals and punctuation", () => {
    const html = highlightJson('{ "a": "x", "n": -1.5e3, "t": true, "z": null }');
    assert.match(html, /<span class="tok-key">"a"<\/span><span class="tok-punc">:<\/span>/);
    assert.match(html, /<span class="tok-str">"x"<\/span>/);
    assert.match(html, /<span class="tok-num">-1\.5e3<\/span>/);
    assert.match(html, /<span class="tok-lit">true<\/span>/);
    assert.match(html, /<span class="tok-lit">null<\/span>/);
    assert.match(html, /<span class="tok-punc">\{<\/span>/);
  });

  it("keeps the text exactly, including spaces and line breaks", () => {
    const text = '{\n  "a": [1, 2],\n  "b": "line with  two spaces"\n}';
    assert.equal(plain(highlightJson(text)), text);
  });

  it("adds one extra line break after a final one, so the last empty row lines up with the textarea", () => {
    assert.equal(plain(highlightJson("{}\n")), "{}\n\n");
    assert.equal(plain(highlightJson("{}")), "{}");
  });

  it("escapes HTML so the text can never become markup", () => {
    const html = highlightJson('{ "a": "<b>&</b>" }');
    assert.ok(!html.includes("<b>"));
    assert.equal(plain(html), '{ "a": "<b>&</b>" }');
  });

  it("copes with half-typed JSON", () => {
    for (const text of ['{ "a": "unfinished', '{ "a": ', "{ nope", '{"a": 1,', "", '"', "\\"]) {
      assert.equal(plain(highlightJson(text)), text);
    }
  });

  it("does not colour a number or word inside a string", () => {
    const html = highlightJson('"true 42"');
    assert.equal(html, '<span class="tok-str">"true 42"</span>');
  });

  it("handles escaped quotes inside a string", () => {
    const html = highlightJson('"say \\"hi\\""');
    assert.equal(html, '<span class="tok-str">"say \\"hi\\""</span>');
  });
});
