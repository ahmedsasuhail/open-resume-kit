// Small helpers for walking and changing the resume data by path, for example ["experience", 0, "title"].
// Pure functions, no DOM, so they can be tested without a browser.

export type Path = (string | number)[];

/** "experience.0.title". Used as a lookup key for form fields. */
export const pathKey = (path: Path): string => path.join(".");

export function getAt(root: unknown, path: Path): unknown {
  let value: unknown = root;
  for (const part of path) {
    if (value === null || typeof value !== "object") return undefined;
    value = (value as Record<string | number, unknown>)[part];
  }
  return value;
}

/** Set a value, creating missing objects and arrays on the way. */
export function setAt(root: Record<string, unknown>, path: Path, value: unknown): void {
  let target: Record<string | number, unknown> = root;
  path.forEach((part, index) => {
    if (index === path.length - 1) {
      target[part] = value;
      return;
    }
    const next = path[index + 1];
    if (target[part] === null || typeof target[part] !== "object") target[part] = typeof next === "number" ? [] : {};
    target = target[part] as Record<string | number, unknown>;
  });
}

/** Remove a key from an object. Used for optional fields that were cleared. */
export function removeAt(root: Record<string, unknown>, path: Path): void {
  const parent = getAt(root, path.slice(0, -1));
  if (parent !== null && typeof parent === "object")
    delete (parent as Record<string | number, unknown>)[path[path.length - 1]!];
}

/** Move an item up (-1) or down (+1). Returns false if it is already at the end. */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): boolean {
  const target = index + delta;
  if (target < 0 || target >= list.length) return false;
  [list[index], list[target]] = [list[target]!, list[index]!];
  return true;
}

/**
 * The longest part of `path` (from the full path up to the empty path) that has something registered.
 * An error on a missing field then shows on the card that should have held it.
 */
export function nearestKey(path: Path, has: (key: string) => boolean): string | null {
  for (let length = path.length; length >= 0; length--) {
    const key = pathKey(path.slice(0, length));
    if (has(key)) return key;
  }
  return null;
}
