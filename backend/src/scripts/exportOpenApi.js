// Writes docs/openapi.json (repo root) so you can import it into Postman.
import fs from "fs/promises";
import path from "path";
import { openApiSpec } from "../docs/openapi.js";

const target = path.resolve("..", "docs", "openapi.json");
await fs.mkdir(path.dirname(target), { recursive: true });
await fs.writeFile(target, `${JSON.stringify(openApiSpec, null, 2)}\n`);
console.log(`✅ Wrote ${target}`);