// Resume schema, text and date rules, and the one-page budget.
// Pure module: no node: imports. The Zod schema is the single source of truth for the data shape.
//
// The layout constants below mirror the CSS in render.ts. If you change that CSS, recheck them.
// See docs/ARCHITECTURE.md ("How to recalibrate").

import { z } from "zod";
import { certificationNote, companyLine, contactItems, educationYears, roleDates, schoolLine } from "./format";
import { textWidth as measuredWidth, type Weight } from "./metrics";

// ---------------------------------------------------------------------------
// Page and layout constants (px)
// ---------------------------------------------------------------------------

export const PAGE_WIDTH = 794;
export const PAGE_HEIGHT = 1123;
const PAD_X = 48;
const PAD_Y = 40;
const CONTENT_WIDTH = PAGE_WIDTH - PAD_X * 2; // 698
/** Spare room kept at the bottom of the page so small drift never causes a second page. */
const SPARE = 20;
export const PAGE_LIMIT = PAGE_HEIGHT - SPARE; // 1103

const LINE = 19.5; // 13px text, line height 1.5
const CONTACT_LINE = 18; // 12px text, line height 1.5
const CONTACT_ROW_GAP = 2;
const HEADING = 21.8; // 12px * 1.4 line + 4px padding + 1px rule
const HEADING_GAP = 6; // gap between a section heading and its content
const GAP = 14; // gap between page sections
const HEADER = 98.5; // name, title and a one-line contact row, with its rule
const ROLE_HEAD = 19; // 13.5px * 1.4 = 18.9, Chrome rounds each header up to 19
const ROLE_HEAD_GAP = 3; // between role header and bullets
const ROLE_FIRST_MARGIN = 2;
const ROLE_NEXT_MARGIN = 4;
const BULLET_GAP = 2;
const SKILL_GAP = 1;
const SKILL_LABEL_WIDTH = 150;
const SKILL_COLUMN_GAP = 12;
const BOTTOM_COLUMN_GAP = 32;
const BULLET_INDENT = 16;
const ROLE_HEAD_GAP_X = 16; // between role title and dates
const CONTACT_GAP_X = 16;
const STACK_GAP = 2;
/** Safety margin subtracted from every text width before wrapping. */
const WIDTH_SAFETY = 1;
/**
 * Text is measured 2% wider than the metrics say. The glyph widths were measured on Windows; Chromium on
 * Linux (CI) renders the same text up to 1.5% wider (measured with npm run calibrate). Without this margin
 * a bullet near the end of a line could wrap on Linux but not in the estimate.
 */
const TEXT_SAFETY = 1.02;

function textWidth(text: string, sizePx: number, weight: Weight): number {
  return measuredWidth(text, sizePx, weight) * TEXT_SAFETY;
}

// ---------------------------------------------------------------------------
// Text measuring and word wrap
// ---------------------------------------------------------------------------

interface Run {
  text: string;
  size: number;
  weight: Weight;
}

type Token = { kind: "word" | "space"; width: number };

function tokenize(runs: Run[]): Token[] {
  const tokens: Token[] = [];
  let word = 0;
  let inWord = false;
  const flush = () => {
    if (inWord) tokens.push({ kind: "word", width: word });
    word = 0;
    inWord = false;
  };
  for (const run of runs) {
    for (const ch of run.text) {
      if (ch === " ") {
        flush();
        tokens.push({ kind: "space", width: textWidth(" ", run.size, run.weight) });
      } else {
        word += textWidth(ch, run.size, run.weight);
        inWord = true;
      }
    }
  }
  flush();
  return tokens;
}

/** Number of lines a text needs in a box of the given width (greedy word wrap, like a browser). */
export function lineCount(runs: Run[], boxWidth: number): number {
  const width = boxWidth - WIDTH_SAFETY;
  let lines = 1;
  let current = 0;
  let pendingSpace = 0;
  const place = (w: number) => {
    if (w > width) {
      // A very long word is broken by character (overflow-wrap: anywhere).
      const extra = Math.floor((w - 1e-6) / width);
      lines += extra;
      current = w - extra * width;
    } else {
      current = w;
    }
  };
  for (const token of tokenize(runs)) {
    if (token.kind === "space") {
      pendingSpace = token.width;
      continue;
    }
    if (current === 0) {
      place(token.width);
    } else if (current + pendingSpace + token.width <= width) {
      current += pendingSpace + token.width;
    } else {
      lines += 1;
      place(token.width);
    }
    pendingSpace = 0;
  }
  return lines;
}

const body = (text: string): Run[] => [{ text, size: 13, weight: 400 }];

function fitsOneLine(runs: Run[], boxWidth: number): boolean {
  return lineCount(runs, boxWidth) === 1;
}

// ---------------------------------------------------------------------------
// Text rules
// ---------------------------------------------------------------------------

// Built with new RegExp and escaped strings on purpose. Do not turn this into a regex literal
// with raw characters: U+2028 would break the source file.
const FORBIDDEN = new RegExp(
  "[\\u0000-\\u001F\\u007F-\\u009F\\u00AD\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u206F\\uFEFF\\uFE0F<>]|\\p{Extended_Pictographic}",
  "u",
);
const MAX_WORD = 40;

/** Spaces, tabs and line breaks around and inside a text are cleaned up, not reported: "  a   b\n" becomes "a b". */
const tidy = (value: string): string => value.replace(/\s+/g, " ").trim();

function text(max: number, min = 1) {
  return z
    .string()
    .overwrite(tidy)
    .min(min, min === 1 ? "must not be empty" : `must be at least ${min} characters`)
    .max(max, `must be at most ${max} characters`)
    .refine((s) => !FORBIDDEN.test(s), "must not contain emoji, hidden characters, < or >")
    .refine(
      (s) => ![...s.split(" ")].some((w) => [...w].length > MAX_WORD),
      `must not contain a word longer than ${MAX_WORD} characters`,
    );
}

const month = z
  .string()
  .overwrite(tidy)
  .regex(/^(19[5-9]\d|20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/, "must be a month in the form YYYY-MM, for example 2022-03");

const year = z
  .number()
  .int("must be a whole year")
  .min(1950, "must be 1950 or later")
  .max(2100, "must be 2100 or earlier");

const linkedinUrl = z
  .string()
  .overwrite(tidy)
  .regex(/^https:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_%.-]+\/?$/, "must be a https://linkedin.com/in/<name> link")
  .max(100);

const githubUrl = z
  .string()
  .overwrite(tidy)
  .regex(/^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/?$/, "must be a https://github.com/<name> link")
  .max(100);

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const basicsSchema = z.strictObject({
  name: text(40),
  title: text(70),
  location: text(50),
  email: z
    .string()
    .overwrite(tidy)
    .max(80, "must be at most 80 characters")
    .regex(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/, "must be a valid email address"),
  phone: z
    .string()
    .overwrite(tidy)
    .regex(/^\+?[0-9][0-9 ()-]{5,24}$/, "must be a phone number such as +351 910 000 000"),
  linkedin: linkedinUrl.optional(),
  github: githubUrl.optional(),
});

const roleSchema = z
  .strictObject({
    title: text(60),
    company: text(50),
    location: text(40),
    start: month,
    end: z.union([month, z.literal("Present")]),
    bullets: z.array(text(170, 8)).min(1, "needs at least 1 bullet").max(6, "can have at most 6 bullets"),
  })
  .superRefine((role, ctx) => {
    if (role.end !== "Present" && role.end < role.start) {
      ctx.addIssue({ code: "custom", path: ["end"], message: "must not be before the start date" });
    }
    const available = CONTENT_WIDTH - ROLE_HEAD_GAP_X - textWidth(roleDates(role), 12, 400);
    const header: Run[] = [
      { text: `${role.title} `, size: 13.5, weight: 600 },
      { text: companyLine(role), size: 13.5, weight: 400 },
    ];
    if (!fitsOneLine(header, available)) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: "title, company and location are too long to fit on one line. Shorten one of them",
      });
    }
  });

const skillSchema = z
  .strictObject({
    label: text(30),
    items: z.array(text(30)).min(1, "needs at least 1 item").max(12, "can have at most 12 items"),
  })
  .superRefine((skill, ctx) => {
    if (!fitsOneLine([{ text: skill.label, size: 13, weight: 600 }], SKILL_LABEL_WIDTH)) {
      ctx.addIssue({ code: "custom", path: ["label"], message: "is too wide for the label column. Shorten it" });
    }
  });

const certificationSchema = z.strictObject({ name: text(60), description: text(50) });

const educationSchema = z
  .strictObject({ degree: text(60), school: text(60), start: year, end: year })
  .superRefine((education, ctx) => {
    if (education.end < education.start) {
      ctx.addIssue({ code: "custom", path: ["end"], message: "must not be before the start year" });
    }
  });

const baseSchema = z.strictObject({
  $schema: z.string().max(200).optional(),
  basics: basicsSchema,
  summary: text(300, 40),
  experience: z.array(roleSchema).min(1, "needs at least 1 role").max(6, "can have at most 6 roles"),
  skills: z.array(skillSchema).min(1, "needs at least 1 row").max(6, "can have at most 6 rows"),
  certifications: z.array(certificationSchema).min(1, "needs at least 1 entry").max(4, "can have at most 4 entries"),
  education: z.array(educationSchema).min(1, "needs at least 1 entry").max(2, "can have at most 2 entries"),
});

export type Resume = z.infer<typeof baseSchema>;

// ---------------------------------------------------------------------------
// Page height estimate
// ---------------------------------------------------------------------------

export interface HeightEstimate {
  /** Estimated height of the whole page content, including the top and bottom padding. */
  total: number;
  /** Highest total that still counts as one page. */
  limit: number;
  /** total / limit, for example 0.9 for 90 percent. */
  fill: number;
  /** Height of each part of the page (without padding and gaps). */
  parts: { header: number; summary: number; experience: number; skills: number; bottom: number };
}

function section(contentHeight: number): number {
  return HEADING + HEADING_GAP + contentHeight;
}

/** Estimate how tall the rendered page is. Slightly conservative on purpose. */
export function estimateHeight(resume: Resume): HeightEstimate {
  // Header: a contact row that wraps adds one more line.
  const items = contactItems(resume.basics);
  let rows = 1;
  let rowWidth = 0;
  for (const item of items) {
    const w = textWidth(item, 12, 400);
    if (rowWidth === 0) rowWidth = w;
    else if (rowWidth + CONTACT_GAP_X + w <= CONTENT_WIDTH - WIDTH_SAFETY) rowWidth += CONTACT_GAP_X + w;
    else {
      rows += 1;
      rowWidth = w;
    }
  }
  const header = HEADER + (rows - 1) * (CONTACT_LINE + CONTACT_ROW_GAP);

  const summary = section(lineCount(body(resume.summary), CONTENT_WIDTH) * LINE);

  let roles = 0;
  resume.experience.forEach((role, index) => {
    const bulletWidth = CONTENT_WIDTH - BULLET_INDENT;
    const bullets = role.bullets.reduce((sum, b) => sum + lineCount(body(b), bulletWidth) * LINE, 0);
    const list = bullets + BULLET_GAP * (role.bullets.length - 1);
    const margin = index === 0 ? ROLE_FIRST_MARGIN : ROLE_NEXT_MARGIN;
    roles += HEADING_GAP + margin + ROLE_HEAD + ROLE_HEAD_GAP + list;
  });
  const experience = HEADING + roles;

  const valueWidth = CONTENT_WIDTH - SKILL_LABEL_WIDTH - SKILL_COLUMN_GAP;
  const rowsHeight = resume.skills.reduce(
    (sum, row) => sum + lineCount(body(row.items.join(", ")), valueWidth) * LINE,
    0,
  );
  const skills = section(rowsHeight + SKILL_GAP * (resume.skills.length - 1));

  const certWidth = ((CONTENT_WIDTH - BOTTOM_COLUMN_GAP) * 2) / 3;
  const eduWidth = (CONTENT_WIDTH - BOTTOM_COLUMN_GAP) / 3;
  const certs = resume.certifications.reduce((sum, c) => {
    const runs: Run[] = [
      { text: `${c.name} `, size: 13, weight: 600 },
      { text: certificationNote(c.description), size: 12, weight: 400 },
    ];
    return sum + lineCount(runs, certWidth) * LINE;
  }, 0);
  const certSection = section(certs + STACK_GAP * (resume.certifications.length - 1));
  const edus = resume.education.reduce((sum, e) => {
    const degree = lineCount([{ text: e.degree, size: 13, weight: 700 }], eduWidth);
    const school = lineCount(body(schoolLine(e)), eduWidth);
    return sum + HEADING_GAP + (degree + school) * LINE;
  }, 0);
  const eduSection = HEADING + edus; // each entry is a direct child of the section, so it carries the 6px gap
  const bottom = Math.max(certSection, eduSection);

  const parts = { header, summary, experience, skills, bottom };
  const total = PAD_Y * 2 + header + summary + experience + skills + bottom + GAP * 4;
  return { total, limit: PAGE_LIMIT, fill: total / PAGE_LIMIT, parts };
}

// ---------------------------------------------------------------------------
// Root schema and entry point
// ---------------------------------------------------------------------------

export const resumeSchema = baseSchema.superRefine((resume, ctx) => {
  // Roles must be newest first, and only the newest role can be "Present".
  resume.experience.forEach((role, index) => {
    if (index > 0 && role.end === "Present") {
      ctx.addIssue({
        code: "custom",
        path: ["experience", index, "end"],
        message: 'only the newest (first) role can end in "Present"',
      });
    }
    if (index > 0 && role.start > resume.experience[index - 1]!.start) {
      ctx.addIssue({
        code: "custom",
        path: ["experience", index, "start"],
        message: "roles must be listed newest first",
      });
    }
  });

  // One-page budget. Skipped quietly if the shape is so wrong that it cannot be measured.
  try {
    const estimate = estimateHeight(resume);
    if (estimate.total > estimate.limit) {
      const over = Math.ceil(estimate.total - estimate.limit);
      ctx.addIssue({
        code: "custom",
        path: [],
        message:
          `the resume is about ${over} px too tall for one page (estimated ${Math.round(estimate.total)} px, limit ${estimate.limit} px). ` +
          "Shorten the summary, remove the weakest bullet of the oldest role, then shorten long bullets",
      });
    }
  } catch {
    // The field errors reported above are enough.
  }
});

export type ParseResult = { ok: true; data: Resume } | { ok: false; errors: string[] };

/** "experience[0].bullets[2]" style path. */
function formatPath(path: PropertyKey[]): string {
  let out = "";
  for (const part of path) {
    if (typeof part === "number") out += `[${part}]`;
    else out += out ? `.${String(part)}` : String(part);
  }
  return out || "(resume)";
}

/** Validate unknown data. Returns every problem, not just the first. */
export function parseResume(data: unknown): ParseResult {
  const result = resumeSchema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: result.error.issues.map((issue) => `${formatPath(issue.path)}: ${issue.message}`) };
}
