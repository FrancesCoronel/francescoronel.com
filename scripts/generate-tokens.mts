// Writes the design tokens in design-tokens/tokens.json into app/globals.css,
// between the BEGIN/END GENERATED TOKENS markers. Run with `npm run tokens`;
// `npm run tokens -- --check` only reports whether the file is up to date.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { replaceGeneratedCss } from "../lib/design-tokens.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cssPath = path.join(root, "app/globals.css");
const current = fs.readFileSync(cssPath, "utf8");
const next = replaceGeneratedCss(current);

if (process.argv.includes("--check")) {
  if (current !== next) {
    console.error("app/globals.css is out of date with design-tokens/tokens.json. Run `npm run tokens`.");
    process.exit(1);
  }
  console.log("app/globals.css matches design-tokens/tokens.json");
} else if (current === next) {
  console.log("app/globals.css already matches design-tokens/tokens.json");
} else {
  fs.writeFileSync(cssPath, next);
  console.log("Updated the generated tokens in app/globals.css");
}
