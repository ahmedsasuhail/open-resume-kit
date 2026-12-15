import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { locate, parsePath, syntaxErrorOffset } from "./locate";

const text = `{
  "basics": { "name": "Jo", "email": "a@b.co" },
  "experience": [
    { "title": "One", "bullets": ["first", "se\\"cond"] },
    { "title": "Two", "bullets": ["third"] }
  ],
  "summary": "Hello, world"
}`;

function valueAt(path: string): string {
  const range = locate(text, parsePath(path));
  return text.slice(range.start, range.end);
}

describe("parsePath", () => {
  it("splits keys and indexes", () => {
    assert.deepEqual(parsePath("experience[0].bullets[2]"), ["experience", 0, "bullets", 2]);
    assert.deepEqual(parsePath("basics.email"), ["basics", "email"]);
    assert.deepEqual(parsePath("(resume)"), []);
  });
});

describe("locate", () => {
  it("finds object members and array elements", () => {
    assert.equal(valueAt("basics.email"), '"a@b.co"');
    assert.equal(valueAt("experience[1].title"), '"Two"');
    assert.equal(valueAt("experience[0].bullets[1]"), '"se\\"cond"');
    assert.equal(valueAt("summary"), '"Hello, world"');
  });

  it("returns the whole document for an empty path", () => {
    assert.equal(valueAt("(resume)"), text);
  });

  it("falls back to the parent when a field is missing", () => {
    const range = locate(text, parsePath("basics.phone"));
    assert.equal(text.slice(range.start, range.end), '{ "name": "Jo", "email": "a@b.co" }');
  });

  it("falls back to the deepest existing value when an index is out of range", () => {
    const range = locate(text, parsePath("experience[5].title"));
    assert.equal(text[range.start], "[");
  });

  it("does not throw on text that is cut off", () => {
    assert.doesNotThrow(() => locate('{ "a": [1, 2', parsePath("a[1]")));
  });
});

describe("syntaxErrorOffset", () => {
  it("reads the position from a JSON.parse message", () => {
    assert.equal(syntaxErrorOffset("Expected property name or '}' in JSON at position 2 (line 1 column 3)"), 2);
    assert.equal(syntaxErrorOffset("something else"), null);
  });
});
