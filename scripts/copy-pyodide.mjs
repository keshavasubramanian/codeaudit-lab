// Copies the Pyodide runtime files from node_modules into public/pyodide/ so the app
// serves them itself (no third-party CDN). Runs before `dev` and `build`.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "pyodide");
// Versioned folder: these files are cached as immutable, so a new version must get a new URL.
const { version } = JSON.parse(readFileSync(join(from, "package.json"), "utf8"));
const base = join(root, "public", "pyodide");
const to = join(base, version);
const files = ["pyodide.mjs", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

rmSync(base, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const f of files) copyFileSync(join(from, f), join(to, f));
console.log(`copied ${files.length} Pyodide runtime files to public/pyodide/${version}/`);
