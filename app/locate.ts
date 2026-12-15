// Finds where a value lives in JSON text, so an error like "experience[0].bullets[2]" can jump to it.
// A small scanner instead of a parser: it must work on text that is valid JSON but not yet a valid resume.

export interface Range {
  start: number;
  end: number;
}

export type PathPart = string | number;

/** "experience[0].bullets[2]" becomes ["experience", 0, "bullets", 2]. "(resume)" becomes []. */
export function parsePath(label: string): PathPart[] {
  if (label.startsWith("(")) return [];
  const parts: PathPart[] = [];
  for (const match of label.matchAll(/\[(\d+)\]|([^.[\]]+)/g)) {
    parts.push(match[1] !== undefined ? Number(match[1]) : match[2]!);
  }
  return parts;
}

function skipSpace(text: string, i: number): number {
  while (i < text.length && /\s/.test(text[i]!)) i++;
  return i;
}

/** Index just after the string that starts at i, or -1 if it never ends. */
function skipString(text: string, i: number): number {
  i++;
  while (i < text.length) {
    if (text[i] === "\\") i += 2;
    else if (text[i] === '"') return i + 1;
    else i++;
  }
  return -1;
}

/** Index just after the value that starts at i, or -1 if the text ends first. */
function skipValue(text: string, start: number): number {
  let i = skipSpace(text, start);
  const first = text[i];
  if (first === '"') return skipString(text, i);
  if (first === "{" || first === "[") {
    let depth = 0;
    while (i < text.length) {
      const ch = text[i]!;
      if (ch === '"') {
        i = skipString(text, i);
        if (i < 0) return -1;
        continue;
      }
      if (ch === "{" || ch === "[") depth++;
      if (ch === "}" || ch === "]") {
        depth--;
        if (depth === 0) return i + 1;
      }
      i++;
    }
    return -1;
  }
  while (i < text.length && !/[,}\]\s]/.test(text[i]!)) i++;
  return i;
}

/** Start of the member or element named by `part` inside the object or array that starts at `pos`, or -1. */
function child(text: string, pos: number, part: PathPart): number {
  const container = text[pos];
  let i = skipSpace(text, pos + 1);
  if (container === "{" && typeof part === "string") {
    while (text[i] === '"') {
      const keyEnd = skipString(text, i);
      if (keyEnd < 0) return -1;
      const key = JSON.parse(text.slice(i, keyEnd)) as string;
      const colon = skipSpace(text, keyEnd);
      if (text[colon] !== ":") return -1;
      const value = skipSpace(text, colon + 1);
      if (key === part) return value;
      const end = skipValue(text, value);
      if (end < 0) return -1;
      i = skipSpace(text, end);
      if (text[i] !== ",") return -1;
      i = skipSpace(text, i + 1);
    }
  }
  if (container === "[" && typeof part === "number") {
    for (let index = 0; i < text.length && text[i] !== "]"; index++) {
      if (index === part) return i;
      const end = skipValue(text, i);
      if (end < 0) return -1;
      i = skipSpace(text, end);
      if (text[i] !== ",") return -1;
      i = skipSpace(text, i + 1);
    }
  }
  return -1;
}

/**
 * Range of the value at `path`. If part of the path is missing (for example a required field that was left
 * out), it returns the deepest value that does exist, which is the object that should have contained it.
 */
export function locate(text: string, path: PathPart[]): Range {
  let start = skipSpace(text, 0);
  let end = Math.max(skipValue(text, start), start);
  for (const part of path) {
    const next = child(text, start, part);
    if (next < 0) break;
    const nextEnd = skipValue(text, next);
    if (nextEnd < 0) break;
    start = next;
    end = nextEnd;
  }
  return { start, end };
}

/** Character offset of a JSON.parse failure, read from the browser's message, or null. */
export function syntaxErrorOffset(message: string): number | null {
  const match = /position (\d+)/.exec(message);
  return match ? Number(match[1]) : null;
}
