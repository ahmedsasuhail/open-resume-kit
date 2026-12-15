import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isRequired, limitsAt } from "./limits";
import { getAt, moveItem, nearestKey, pathKey, removeAt, setAt } from "./paths";

describe("paths", () => {
  it("reads and writes by path", () => {
    const data: Record<string, unknown> = { a: { b: [{ c: 1 }] } };
    assert.equal(getAt(data, ["a", "b", 0, "c"]), 1);
    assert.equal(getAt(data, ["a", "x", 0]), undefined);
    setAt(data, ["a", "b", 0, "c"], 2);
    assert.equal(getAt(data, ["a", "b", 0, "c"]), 2);
  });

  it("creates missing objects and arrays", () => {
    const data: Record<string, unknown> = {};
    setAt(data, ["list", 0, "name"], "x");
    assert.deepEqual(data, { list: [{ name: "x" }] });
  });

  it("removes a key", () => {
    const data: Record<string, unknown> = { basics: { github: "g", name: "n" } };
    removeAt(data, ["basics", "github"]);
    assert.deepEqual(data, { basics: { name: "n" } });
  });

  it("moves items and refuses to move past the ends", () => {
    const list = ["a", "b", "c"];
    assert.equal(moveItem(list, 2, 1), false);
    assert.equal(moveItem(list, 0, -1), false);
    assert.equal(moveItem(list, 0, 1), true);
    assert.deepEqual(list, ["b", "a", "c"]);
  });

  it("finds the nearest registered container for an error path", () => {
    const known = new Set(["", "experience", "experience.0"]);
    assert.equal(
      nearestKey(["experience", 0, "title"], (k) => known.has(k)),
      "experience.0",
    );
    assert.equal(
      nearestKey(["skills", 2], (k) => known.has(k)),
      "",
    );
    assert.equal(
      nearestKey([], () => false),
      null,
    );
    assert.equal(pathKey(["experience", 0, "title"]), "experience.0.title");
  });
});

describe("limits come from the schema", () => {
  it("reads text, list and year limits", () => {
    assert.equal(limitsAt(["basics", "name"]).maxLength, 40);
    assert.equal(limitsAt(["summary"]).maxLength, 300);
    assert.equal(limitsAt(["experience"]).maxItems, 6);
    assert.equal(limitsAt(["experience", 0, "bullets"]).maxItems, 6);
    assert.equal(limitsAt(["experience", 0, "bullets", 0]).maxLength, 170);
    assert.equal(limitsAt(["education", 0, "start"]).minimum, 1950);
  });

  it("knows which fields are required", () => {
    assert.equal(isRequired(["basics", "name"]), true);
    assert.equal(isRequired(["basics", "linkedin"]), false);
    assert.equal(isRequired(["basics", "github"]), false);
  });
});

import { friendly } from "./fields";

describe("friendly messages", () => {
  it("rewrites the checker's type messages", () => {
    assert.equal(friendly("Invalid input: expected number, received undefined"), "is required");
    assert.equal(friendly("Invalid input: expected string, received number"), "must be a string");
    assert.equal(friendly("must be at least 8 characters"), "must be at least 8 characters");
  });
});
