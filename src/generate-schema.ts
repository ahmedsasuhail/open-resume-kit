// Node only. Writes schema/resume.schema.json from the Zod schema.
// The JSON Schema is guidance for editors and for whoever writes the JSON. It cannot express the
// date-order rules or the one-page budget; the build is the final judge.

import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { resumeSchema } from "./schema";

const OUTPUT = "schema/resume.schema.json";

const jsonSchema = z.toJSONSchema(resumeSchema, { io: "input" });

mkdirSync("schema", { recursive: true });
writeFileSync(OUTPUT, JSON.stringify(jsonSchema, null, 2) + "\n", "utf8");
console.log(`Wrote ${OUTPUT}`);
