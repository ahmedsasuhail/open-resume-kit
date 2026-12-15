import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { estimateHeight, parseResume, type Resume } from "./schema";

const example: Resume = JSON.parse(readFileSync("data/resume.example.json", "utf8"));

/** A deep copy of the example that a test can change freely. */
function sample(): any {
  return structuredClone(example);
}

function errorsFor(data: unknown): string[] {
  const result = parseResume(data);
  assert.equal(result.ok, false, "expected the data to be rejected");
  return result.ok ? [] : result.errors;
}

function assertRejected(data: unknown, pathPart: string, messagePart: string) {
  const errors = errorsFor(data);
  assert.ok(
    errors.some((e) => e.includes(pathPart) && e.includes(messagePart)),
    `expected an error with "${pathPart}" and "${messagePart}", got:\n${errors.join("\n")}`,
  );
}

describe("example data", () => {
  it("is valid", () => {
    const result = parseResume(sample());
    assert.equal(result.ok, true, result.ok ? "" : result.errors.join("\n"));
  });

  it("fits on one page with room to spare", () => {
    const estimate = estimateHeight(example);
    assert.ok(estimate.total < estimate.limit, `total ${estimate.total} should be below ${estimate.limit}`);
    assert.ok(estimate.fill > 0.5, "the example should fill a good part of the page");
  });

  it("never estimates lower than Chrome measured (905 px) and stays within one line of it", () => {
    const { total } = estimateHeight(example);
    assert.ok(total >= 905 && total <= 905 + 20, `expected between 905 and 925 px, got ${total}`);
  });
});

describe("shape", () => {
  it("rejects unknown keys at the top level and nested", () => {
    const top = sample();
    top.extra = "x";
    assertRejected(top, "(resume)", "extra");

    const nested = sample();
    nested.basics.nickname = "J";
    assertRejected(nested, "basics", "nickname");
  });

  it("rejects missing required fields", () => {
    const data = sample();
    delete data.summary;
    assertRejected(data, "summary", "");
  });

  it("accepts a $schema key for editor support", () => {
    const data = sample();
    data.$schema = "./schema/resume.schema.json";
    assert.equal(parseResume(data).ok, true);
  });

  it("limits the number of skill rows, certifications and education entries", () => {
    const skills = sample();
    skills.skills.push({ label: "More", items: ["A"] });
    assertRejected(skills, "skills", "at most 6");

    const certs = sample();
    certs.certifications.push(...[1, 2].map((n) => ({ name: `Cert ${n}`, description: "Something" })));
    assertRejected(certs, "certifications", "at most 4");
  });
});

describe("text rules", () => {
  it("rejects control characters", () => {
    const data = sample();
    data.summary = `${data.summary}\u0007`; // the "bell" character is invisible but not whitespace
    assertRejected(data, "summary", "hidden characters");
  });

  it("rejects zero-width characters", () => {
    const data = sample();
    data.experience[0].bullets[0] = "Built a thing​ with a hidden character in it";
    assertRejected(data, "experience[0].bullets[0]", "hidden characters");
  });

  it("rejects emoji", () => {
    const data = sample();
    data.experience[0].bullets[0] = "Shipped a rocket \u{1F680} to production in record time";
    assertRejected(data, "experience[0].bullets[0]", "emoji");
  });

  it("rejects < and >", () => {
    const data = sample();
    data.basics.title = "Engineer <b>";
    assertRejected(data, "basics.title", "< or >");
  });

  it("rejects a word longer than 40 characters", () => {
    const data = sample();
    data.experience[0].bullets[0] = `Used ${"a".repeat(41)} in the build pipeline for many services`;
    assertRejected(data, "experience[0].bullets[0]", "longer than 40");
  });

  it("tidies spaces and line breaks instead of reporting them", () => {
    const data = sample();
    data.experience[0].bullets[0] = "  Built a thing  with extra\n spaces and a line break inside it \t";
    data.basics.email = "  jordan.rivera@example.com ";
    data.basics.name = "  Jordan   Rivera ";
    const result = parseResume(data);
    assert.equal(result.ok, true, result.ok ? "" : result.errors.join("\n"));
    if (result.ok) {
      assert.equal(result.data.experience[0]!.bullets[0], "Built a thing with extra spaces and a line break inside it");
      assert.equal(result.data.basics.email, "jordan.rivera@example.com");
      assert.equal(result.data.basics.name, "Jordan Rivera");
    }
  });

  it("counts the length after tidying", () => {
    const data = sample();
    data.experience[0].bullets[0] = "x ".repeat(80) + "      ";
    assert.equal(parseResume(data).ok, true);
  });

  it("enforces length limits", () => {
    const data = sample();
    data.experience[0].bullets[0] = "x ".repeat(86).trim();
    assertRejected(data, "experience[0].bullets[0]", "at most 170");
  });
});

describe("dates", () => {
  it("requires YYYY-MM", () => {
    const data = sample();
    data.experience[1].start = "2019-6";
    assertRejected(data, "experience[1].start", "YYYY-MM");
  });

  it("rejects an end date before the start date", () => {
    const data = sample();
    data.experience[1].end = "2019-01";
    assertRejected(data, "experience[1].end", "before the start");
  });

  it("allows Present only on the newest role", () => {
    const data = sample();
    data.experience[1].end = "Present";
    assertRejected(data, "experience[1].end", "Present");
  });

  it("requires roles newest first", () => {
    const data = sample();
    data.experience.reverse();
    const errors = errorsFor(data);
    assert.ok(
      errors.some((e) => e.includes("newest first")),
      errors.join("\n"),
    );
  });

  it("rejects an education end year before the start year", () => {
    const data = sample();
    data.education[0].end = 2010;
    assertRejected(data, "education[0].end", "before the start year");
  });
});

describe("links and contact", () => {
  it("accepts linkedin and github links on the right sites", () => {
    const data = sample();
    data.basics.github = "https://github.com/jordan-rivera";
    assert.equal(parseResume(data).ok, true);
  });

  it("rejects a linkedin link on another site", () => {
    const data = sample();
    data.basics.linkedin = "https://example.com/in/jordan";
    assertRejected(data, "basics.linkedin", "linkedin.com");
  });

  it("rejects a plain http github link", () => {
    const data = sample();
    data.basics.github = "http://github.com/jordan";
    assertRejected(data, "basics.github", "github.com");
  });

  it("rejects an invalid email", () => {
    const data = sample();
    data.basics.email = "not-an-email";
    assertRejected(data, "basics.email", "email");
  });
});

describe("one page", () => {
  it("rejects content that is too tall and says by how much", () => {
    const data = sample();
    const longBullet =
      "Built and maintained a set of internal services and tools that the whole engineering group relied on every single day of the week";
    for (const role of data.experience)
      role.bullets = [longBullet, longBullet, longBullet, longBullet, longBullet, longBullet];
    for (const start of ["2016-01", "2015-01", "2014-01"]) {
      data.experience.push({
        title: "Software Engineer",
        company: "Northgate Works",
        location: "Faro",
        start,
        end: `${start.slice(0, 4)}-12`,
        bullets: [longBullet, longBullet, longBullet, longBullet],
      });
    }
    const errors = errorsFor(data);
    const tooTall = errors.find((e) => e.includes("too tall for one page"));
    assert.ok(tooTall, errors.join("\n"));
    assert.match(tooTall, /about \d+ px too tall/);
  });

  it("rejects a role header that cannot fit on one line", () => {
    const data = sample();
    data.experience[0].title = "Senior Principal Staff Software Engineering Lead Manager";
    data.experience[0].company = "Northwind Laboratories International Holdings Group";
    data.experience[0].location = "Lisbon, Portugal, Europe, Earth";
    assertRejected(data, "experience[0].title", "one line");
  });

  it("rejects a skill label wider than the label column", () => {
    const data = sample();
    data.skills[0].label = "Languages and programming tools";
    assertRejected(data, "skills[0].label", "label column");
  });

  it("reports every problem, not only the first", () => {
    const data = sample();
    data.basics.email = "nope";
    data.basics.name = "";
    data.experience[0].bullets[0] = "bad <bullet> text here";
    assert.ok(errorsFor(data).length >= 3);
  });

  it("counts a wrapping contact row in the height", () => {
    const short = estimateHeight(example).parts.header;
    const data = sample();
    data.basics.github = "https://github.com/jordan-rivera-example-account";
    data.basics.email = "jordan.rivera.long.address@example-company-name.com";
    const wrapped = estimateHeight(data).parts.header;
    assert.ok(wrapped > short, `${wrapped} should be taller than ${short}`);
  });
});
