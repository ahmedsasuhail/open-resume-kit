// Plain-language wording for the problems the checker finds, shown under the fields of the form.
//
// The schema's own messages (src/schema.ts) are short and exact. They are good for the command line and the
// tests, but they read like rules. Here each one is turned into a sentence that says what to do, using the
// field's current length where that helps. Unknown messages are only tidied up (capital letter, full stop).

export interface ProblemContext {
  /** Characters in the field's text right now, when it is text. */
  length?: number;
  /** True when the field has nothing in it yet. */
  empty?: boolean;
}

const sentence = (text: string): string => {
  const trimmed = text.trim();
  const first = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(first) ? first : `${first}.`;
};

/** The schema says "bullets" and "rows"; the form calls them what the person sees on screen. */
const NAMES: Record<string, string> = {
  bullet: "achievement",
  bullets: "achievements",
  row: "skill group",
  rows: "skill groups",
  entry: "entry",
  entries: "entries",
  role: "role",
  roles: "roles",
  item: "item",
  items: "items",
};
const nameFor = (word: string): string => NAMES[word] ?? word;

/** One entry: a pattern for the checker's message, and the wording to show instead. */
const RULES: [RegExp, (match: RegExpExecArray, context: ProblemContext) => string][] = [
  [/^must not be empty$/, () => "This can't be left empty."],
  [/^is required$/, () => "This is required."],
  [
    /^must be at least (\d+) characters$/,
    (m, c) => `Too short: write at least ${m[1]} characters${c.length === undefined ? "" : ` (now ${c.length})`}.`,
  ],
  [
    /^must be at most (\d+) characters$/,
    (m, c) => {
      const max = Number(m[1]);
      const over = c.length === undefined ? "" : ` (now ${c.length}, so remove ${c.length - max})`;
      return `Too long: the limit is ${max} characters${over}.`;
    },
  ],
  [/^must be a valid email address$/, () => "Enter a valid email address, like name@example.com."],
  [
    /^must be a phone number/,
    () => "Enter a phone number, like +351 910 000 000. Use digits, spaces, brackets, dashes and a leading +.",
  ],
  [/linkedin\.com/, () => "Use your LinkedIn profile link, like https://www.linkedin.com/in/your-name."],
  [/github\.com/, () => "Use your GitHub profile link, like https://github.com/your-name."],
  [
    /^must be a month in the form YYYY-MM/,
    (_, c) => (c.empty ? "Choose a month." : "Use the format YYYY-MM, for example 2022-03."),
  ],
  [/^must not be before the start date$/, () => "The end date can't be earlier than the start date."],
  [/^must not be before the start year$/, () => "The end year can't be earlier than the start year."],
  [
    /^only the newest \(first\) role can end in "Present"$/,
    () => 'Only your newest role can be marked "I currently work here". Untick it, or move this role to the top.',
  ],
  [
    /^roles must be listed newest first$/,
    () => "Roles go newest first, but this one starts later than the role above it. Move it up.",
  ],
  [/^must not contain emoji/, () => "Remove emoji, hidden characters and the < and > characters."],
  [
    /^must not contain a word longer than (\d+) characters$/,
    (m) => `One word is longer than ${m[1]} characters. Check for a missing space.`,
  ],
  [
    /too long to fit on one line/,
    () => "The title, company and location don't fit on one line together. Shorten one of them.",
  ],
  [/too wide for the label column/, () => "This name is too wide for the label column. Shorten it."],
  [/^must be a whole year$/, () => "Enter a whole year, like 2017."],
  [/^must be (\d+) or later$/, (m) => `Enter a year from ${m[1]} onwards.`],
  [/^must be (\d+) or earlier$/, (m) => `Enter a year up to ${m[1]}.`],
  [/^needs at least (\d+) (.+)$/, (m) => `Add at least ${m[1]} ${nameFor(m[2]!)}.`],
  [/^can have at most (\d+) (.+)$/, (m) => `You can have at most ${m[1]} ${nameFor(m[2]!)}. Remove one.`],
  [/received undefined/, () => "This is required."], // before the type rules below: it is the more specific one
  [/expected number/, () => "Enter a number."],
  [/expected string/, () => "This should be text."],
];

/** Wording for a problem found under a field. */
export function describeProblem(detail: string, context: ProblemContext = {}): string {
  for (const [pattern, write] of RULES) {
    const match = pattern.exec(detail);
    if (match) return write(match, context);
  }
  return sentence(detail);
}

export interface PageProblem {
  /** How far over one page the resume is, in px, or null if the message is not the one-page message. */
  over: number | null;
  /** Roughly how many lines of text that is. */
  lines: number | null;
}

const BODY_LINE_PX = 19.5;

/** Reads the "about N px too tall" message. */
export function readPageProblem(detail: string): PageProblem {
  const match = /about (\d+) px too tall/.exec(detail);
  if (!match) return { over: null, lines: null };
  const over = Number(match[1]);
  return { over, lines: Math.max(1, Math.ceil(over / BODY_LINE_PX)) };
}

/**
 * A friendly line for a JSON typo. Browsers word these differently ("... at position 12 (line 3 column 5)"),
 * so it uses the line and column when the browser gives them and otherwise says it more simply.
 */
export function describeSyntaxProblem(browserMessage: string): string {
  const where = /line (\d+) column (\d+)/.exec(browserMessage);
  const place = where ? ` near line ${where[1]}, column ${where[2]}` : "";
  return `The JSON has a typo${place}. Look for a missing comma, quote or bracket, or a stray character.`;
}

/** The one-page problem as a sentence, for places without room for a banner. Null for any other message. */
export function describePageProblem(detail: string): string | null {
  const { over, lines } = readPageProblem(detail);
  if (over === null) return null;
  return `Too long for one page: about ${over} px over, roughly ${lines} line${lines === 1 ? "" : "s"}. Shorten the summary, remove the weakest achievement of the oldest role, then shorten the longest ones.`;
}
