// Vercel functions cannot require() ES modules. The HTML sanitizer
// (sanitize-html → htmlparser2 12 → domutils 4) is ESM underneath, which is
// safe only while Next bundles it into the server chunks instead of loading
// it from node_modules at runtime. Run after `npm run build`; fails if the
// sanitizer became an external package or is missing from the build.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const SERVER_DIR = ".next/server";
const EXTERNALS_DIR = ".next/node_modules";
const PACKAGES = ["sanitize-html", "htmlparser2", "domutils", "domhandler", "dom-serializer", "entities"];
// A string that only appears in sanitize-html's own source.
const MARKER = "allowedSchemesAppliedToAttributes";

function* jsFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* jsFiles(path);
    else if (entry.name.endsWith(".js")) yield path;
  }
}

if (!existsSync(SERVER_DIR)) {
  console.error(`${SERVER_DIR} not found; run npm run build first.`);
  process.exit(1);
}

const problems = [];

if (existsSync(EXTERNALS_DIR)) {
  for (const name of readdirSync(EXTERNALS_DIR)) {
    const pkg = PACKAGES.find((p) => name === p || name.startsWith(`${p}-`));
    if (pkg) problems.push(`${pkg} is an external package (${EXTERNALS_DIR}/${name})`);
  }
}

const externalRef = new RegExp(`(?:require|import|\\.y)\\(\\s*["'](${PACKAGES.join("|")})(?:[-/"'])`);
let bundled = false;
for (const file of jsFiles(SERVER_DIR)) {
  const text = readFileSync(file, "utf8");
  if (!bundled && text.includes(MARKER)) bundled = true;
  const match = text.match(externalRef);
  if (match) problems.push(`${file} loads ${match[1]} from node_modules at runtime`);
}

if (!bundled) problems.push("sanitize-html was not found in the server build");

if (problems.length) {
  console.error("Sanitizer bundling check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Sanitizer is bundled into the server build (no runtime require of ESM packages).");
