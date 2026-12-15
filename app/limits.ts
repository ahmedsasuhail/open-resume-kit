// Limits for the form (character counts, item counts, year ranges), read from the Zod schema through
// its JSON Schema. The schema stays the single source of truth: nothing is repeated here.

import { z } from "zod";
import { resumeSchema } from "../src/schema";
import type { Path } from "./paths";

export interface Limits {
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
}

type Node = { properties?: Record<string, Node>; items?: Node; required?: string[] } & Limits;

const root = z.toJSONSchema(resumeSchema, { io: "input" }) as Node;

function nodeAt(path: Path): Node | undefined {
  let node: Node | undefined = root;
  for (const part of path) node = typeof part === "number" ? node?.items : node?.properties?.[part];
  return node;
}

export function limitsAt(path: Path): Limits {
  return nodeAt(path) ?? {};
}

/** True when the schema lists the key as required in its parent object. */
export function isRequired(path: Path): boolean {
  const parent = nodeAt(path.slice(0, -1));
  return parent?.required?.includes(String(path[path.length - 1])) ?? false;
}
