import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describePageProblem, describeProblem, describeSyntaxProblem, readPageProblem } from "./messages";

describe("describeProblem", () => {
  it("says what to do for the common problems", () => {
    assert.equal(
      describeProblem("must be a valid email address"),
      "Enter a valid email address, like name@example.com.",
    );
    assert.match(describeProblem("must be a phone number such as +351 910 000 000"), /like \+351 910 000 000/);
    assert.match(describeProblem("must be a https://linkedin.com/in/<name> link"), /LinkedIn profile link/);
    assert.match(describeProblem("must be a https://github.com/<name> link"), /GitHub profile link/);
    assert.equal(describeProblem("must not be empty"), "This can't be left empty.");
  });

  it("uses the current length when it knows it", () => {
    assert.equal(
      describeProblem("must be at least 8 characters", { length: 3 }),
      "Too short: write at least 8 characters (now 3).",
    );
    assert.equal(
      describeProblem("must be at most 170 characters", { length: 175 }),
      "Too long: the limit is 170 characters (now 175, so remove 5).",
    );
    assert.equal(describeProblem("must be at most 40 characters"), "Too long: the limit is 40 characters.");
  });

  it("asks for a month when the date is empty", () => {
    assert.equal(
      describeProblem("must be a month in the form YYYY-MM, for example 2022-03", { empty: true }),
      "Choose a month.",
    );
    assert.match(describeProblem("must be a month in the form YYYY-MM, for example 2022-03"), /YYYY-MM/);
  });

  it("explains date and order problems", () => {
    assert.equal(
      describeProblem("must not be before the start date"),
      "The end date can't be earlier than the start date.",
    );
    assert.match(
      describeProblem('only the newest (first) role can end in "Present"'),
      /I currently work here.*move this role to the top/,
    );
    assert.match(describeProblem("roles must be listed newest first"), /Move it up/);
    assert.equal(describeProblem("must be 1950 or later"), "Enter a year from 1950 onwards.");
  });

  it("turns list limits into instructions, with the names people see on screen", () => {
    assert.equal(describeProblem("needs at least 1 bullet"), "Add at least 1 achievement.");
    assert.equal(describeProblem("can have at most 6 bullets"), "You can have at most 6 achievements. Remove one.");
    assert.equal(describeProblem("needs at least 1 row"), "Add at least 1 skill group.");
    assert.equal(describeProblem("can have at most 4 entries"), "You can have at most 4 entries. Remove one.");
  });

  it("explains a JSON typo", () => {
    assert.match(
      describeSyntaxProblem("Expected property name or '}' in JSON at position 2 (line 1 column 3)"),
      /near line 1, column 3/,
    );
    assert.match(describeSyntaxProblem("Unexpected end of JSON input"), /^The JSON has a typo\. Look for/);
  });

  it("explains the checker's raw type messages", () => {
    assert.equal(describeProblem("Invalid input: expected number, received undefined"), "This is required.");
    assert.equal(describeProblem("Invalid input: expected number, received string"), "Enter a number.");
  });

  it("tidies a message it does not know", () => {
    assert.equal(describeProblem("something odd"), "Something odd.");
  });
});

describe("readPageProblem", () => {
  it("reads how far over one page the resume is", () => {
    const text =
      "the resume is about 306 px too tall for one page (estimated 1409 px, limit 1103 px). Shorten the summary";
    assert.deepEqual(readPageProblem(text), { over: 306, lines: 16 });
  });

  it("returns nothing for other messages", () => {
    assert.deepEqual(readPageProblem("must be a valid email address"), { over: null, lines: null });
  });
});

describe("describePageProblem", () => {
  it("writes the one-page problem as a sentence", () => {
    const text =
      "the resume is about 306 px too tall for one page (estimated 1409 px, limit 1103 px). Shorten the summary";
    assert.match(describePageProblem(text)!, /^Too long for one page: about 306 px over, roughly 16 lines\./);
  });

  it("returns null for other messages", () => {
    assert.equal(describePageProblem("must be a valid email address"), null);
  });
});
