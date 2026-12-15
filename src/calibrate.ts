// Node only. Checks the page-height estimate against real Chromium.
// For the example and several generated near-maximum resumes it renders the page, measures the real
// height, and fails if the estimate is LOWER than the real height (the estimate must never be optimistic).
//
//   npm run calibrate

import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { loadFontCss } from "./fonts.node.ts";
import { renderResume } from "./render";
import { textWidth } from "./metrics";
import { estimateHeight, parseResume, type Resume } from "./schema";

const WORDS = (
  "built led shipped migrated designed reduced improved automated introduced mentored refactored the a an of for " +
  "with across using on to and that into from web platform backend frontend service pipeline dashboard customer " +
  "onboarding checkout payments search catalog reporting testing deployment monitoring latency reliability " +
  "throughput queue cache database schema migration release team quarterly weekly cloud container infrastructure " +
  "analytics integration workflow documentation review incident response performance security accessibility"
).split(" ");

/** Small seeded random generator, so the check is repeatable. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function sentence(next: () => number, maxLength: number): string {
  const words: string[] = [];
  for (;;) {
    const word = WORDS[Math.floor(next() * WORDS.length)]!;
    if ([...words, word].join(" ").length > maxLength - 1) break;
    words.push(word);
  }
  const text = words.join(" ");
  return text[0]!.toUpperCase() + text.slice(1) + ".";
}

/** A generated resume, shortened until it passes validation (so it is as full as the rules allow). */
function generate(seed: number, bulletLength: number, wideContact: boolean): Resume {
  const next = random(seed);
  const example: Resume = JSON.parse(readFileSync("data/resume.example.json", "utf8"));
  const ranges = [
    ["2023-05", "Present"],
    ["2021-02", "2023-04"],
    ["2019-01", "2021-01"],
    ["2017-03", "2018-12"],
  ] as const;
  const resume: Resume = structuredClone(example);
  resume.summary = sentence(next, 298);
  resume.experience = ranges.map(([start, end]) => ({
    title: "Senior Software Engineer",
    company: "Northwind Labs",
    location: "Lisbon",
    start,
    end,
    bullets: Array.from({ length: 6 }, () => sentence(next, bulletLength)),
  }));
  resume.skills = resume.skills.map((row) => ({
    label: row.label,
    items: Array.from({ length: 8 }, () => WORDS[Math.floor(next() * WORDS.length)]!),
  }));
  resume.certifications = Array.from({ length: 4 }, (_, i) => ({
    name: `Cloud Developer Certificate ${i + 1}`,
    description: sentence(next, 40).slice(0, -1),
  }));
  resume.education.push({
    degree: "MSc Software Engineering",
    school: "Northgate Technical University",
    start: 2017,
    end: 2019,
  });
  if (wideContact) {
    resume.basics.github = "https://github.com/jordan-rivera-example-account";
    resume.basics.email = "jordan.rivera.long.address@example-company-name.com";
  }
  // Remove the last bullet of the oldest role that has more than one, until the resume is valid.
  while (!parseResume(resume).ok) {
    const role = [...resume.experience].reverse().find((r) => r.bullets.length > 1);
    if (!role) throw new Error(`Cannot shorten generated resume (seed ${seed}) enough to pass validation`);
    role.bullets.pop();
  }
  return resume;
}

const cases: { name: string; resume: Resume }[] = [
  { name: "example", resume: JSON.parse(readFileSync("data/resume.example.json", "utf8")) },
  { name: "full, long bullets", resume: generate(1, 165, false) },
  { name: "full, wide contact row", resume: generate(2, 150, true) },
  { name: "full, medium bullets", resume: generate(3, 110, true) },
  { name: "full, short bullets", resume: generate(4, 70, false) },
];

const fontCss = loadFontCss();
const browser = await chromium.launch();
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  console.log("case                     estimate   real   difference");
  for (const { name, resume } of cases) {
    const estimate = estimateHeight(resume).total;
    await page.setContent(renderResume(resume, { fontCss }), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const measured = await page.evaluate(() => {
      const el = document.getElementById("page")!;
      el.style.height = "auto";
      el.style.overflow = "visible";
      return { total: el.offsetHeight, parts: [...el.children].map((child) => child.getBoundingClientRect().height) };
    });
    const real = measured.total;
    const diff = estimate - real;
    // A small tolerance for sub-pixel rounding. Anything lower than that means the estimate is optimistic.
    const bad = diff < -1;
    if (bad) {
      failed = true;
      const e = estimateHeight(resume).parts;
      const names = ["header", "summary", "experience", "skills", "bottom"] as const;
      // measured.parts skips the hidden warning banner? It is outside #page, so the five children match the parts.
      // Real unwrapped width of every bullet against the width the estimate assumes.
      const widths = await page.evaluate(() =>
        [...document.querySelectorAll("li")].map((li) => {
          const probe = document.createElement("span");
          probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
          probe.textContent = li.textContent;
          li.parentElement!.appendChild(probe);
          const width = probe.getBoundingClientRect().width;
          probe.remove();
          return { text: li.textContent ?? "", width };
        }),
      );
      const ratios = widths.map((w) => w.width / textWidth(w.text, 13, 400));
      console.log(
        `    bullet width real/estimate: min ${Math.min(...ratios).toFixed(4)}, max ${Math.max(...ratios).toFixed(4)}`,
      );
      names.forEach((part, i) => {
        const delta = e[part] - (measured.parts[i] ?? 0);
        if (Math.abs(delta) > 0.5)
          console.log(`    ${part}: estimate ${e[part].toFixed(1)}, real ${(measured.parts[i] ?? 0).toFixed(1)}`);
      });
    }
    console.log(
      `${name.padEnd(24)} ${estimate.toFixed(1).padStart(8)} ${String(real).padStart(6)} ${diff.toFixed(1).padStart(10)}${bad ? "  TOO LOW" : ""}`,
    );
  }
} finally {
  await browser.close();
}

if (failed) {
  console.error("The page estimate is lower than the real height. Recalibrate the constants in src/schema.ts.");
  process.exit(1);
}
console.log("OK: the estimate is never lower than the real height.");
