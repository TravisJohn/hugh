// Copies Travis's standalone learning apps into public/apps/, where Bola serves them.
//
//   npm run apps:import              every app
//   npm run apps:import -- dosage    just the ones named
//
// Each app lives in its own folder beside this repository (or in APPS_SOURCE) and
// stays the one place it is edited; public/apps/ is a built copy, never edited by hand.
// It only reads those folders. This repository is public, so whatever is copied here is
// published: leave out private pages, and anything Travis may not redistribute.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public", "apps");

/** The folder holding the apps: APPS_SOURCE, or the nearest one above this repository that has them. */
function findSource() {
  if (process.env.APPS_SOURCE) return resolve(process.env.APPS_SOURCE);
  for (let dir = dirname(resolve(ROOT)); dir !== dirname(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, "Math Primers"))) return dir;
  }
  throw new Error("Can't find the apps. Set APPS_SOURCE to the folder that holds them.");
}
const SOURCE = findSource();

const files = dir => readdirSync(dir, { recursive: true })
  .map(name => join(dir, String(name)))
  .filter(path => statSync(path).isFile());

/** Rewrites one file, and stops if the text it expected has gone. */
function edit(path, changes) {
  let text = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  for (const [from, to] of changes) {
    const next = text.replace(from, to);
    if (next === text) throw new Error(`${path}: nothing matched ${from}`);
    text = next;
  }
  writeFileSync(path, text);
}

function vite(folder) {
  return (id, out) => {
    const from = join(SOURCE, folder);
    execFileSync(process.execPath, [
      join(from, "node_modules", "vite", "bin", "vite.js"), "build",
      `--base=/apps/${id}/`, "--outDir", out, "--emptyOutDir", "--logLevel", "error",
    ], { cwd: from, stdio: "inherit" });
  };
}

function copy(folder, names) {
  return (_id, out) => {
    mkdirSync(out, { recursive: true });
    if (!names) return cpSync(join(SOURCE, folder), out, { recursive: true });
    for (const [from, to = from] of names) cpSync(join(SOURCE, folder, from), join(out, to), { recursive: true });
  };
}

/**
 * DuckDB's engine is 36-41 MB a copy, too big to keep in Git. The published package
 * has the same files, so the app loads them from there, once their contents match.
 */
function duckdbFromCdn(folder) {
  return async (id, out) => {
    const { version } = JSON.parse(readFileSync(join(SOURCE, folder, "node_modules/@duckdb/duckdb-wasm/package.json"), "utf8"));
    const sha = bytes => createHash("sha256").update(bytes).digest("hex");
    for (const wasm of files(out).filter(path => path.endsWith(".wasm"))) {
      const name = relative(join(out, "assets"), wasm);
      const kind = /^duckdb-(eh|mvp)-/.exec(name)?.[1];
      if (!kind) throw new Error(`${id}: unexpected engine file ${name}`);
      const url = `https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@${version}/dist/duckdb-${kind}.wasm`;
      const reply = await fetch(url);
      if (!reply.ok || sha(Buffer.from(await reply.arrayBuffer())) !== sha(readFileSync(wasm))) {
        throw new Error(`${id}: ${url} is not the file this app was built with`);
      }
      const users = files(out).filter(path => path.endsWith(".js") && readFileSync(path, "utf8").includes(name));
      if (users.length === 0) throw new Error(`${id}: nothing loads ${name}`);
      for (const user of users) edit(user, [[`/apps/${id}/assets/${name}`, url]]);
      rmSync(wasm);
    }
  };
}

/** The Fabric deck was written from a paid course, so only the AWS deck is published. */
function awsDeckOnly(_id, out) {
  edit(join(out, "bank.js"), [
    [/^const fabricDomains = \[\n[\s\S]*?^\];\n/m, ""],
    [/^const fabricCards = \[\n[\s\S]*?^\];\n/m, ""],
    [/^ {2}\{"id":"dp-700".*\n/m, ""],
  ]);
  edit(join(out, "index.html"), [
    [" and Microsoft Fabric DP-700 exams", " exam"],
    [/ *<option value="dp-700">.*\n/, ""],
  ]);
  edit(join(out, "manifest.webmanifest"), [[" and Microsoft Fabric DP-700", ""]]);
}

/** Leaves out the owner's private practice room, and a display font licensed for personal use only. */
function publicNinja(id, out) {
  for (const path of files(out)) {
    if (/^(drills\.html|assets[\\/]drills-.*)$/.test(relative(out, path))) rmSync(path);
  }
  rmSync(join(out, "fonts"), { recursive: true });
  edit(join(out, "index.html"), [[/ *<span class="footer-credit">Headings in .*\n/, ""]]);
  for (const path of files(out)) {
    if (!/\.(html|js|css)$/.test(path)) continue;
    const text = readFileSync(path, "utf8");
    writeFileSync(path, text
      .replace(/@font-face\{font-family:Benitsuki;[^}]*\}/g, "")
      .replace(/"?Benitsuki"?, ?/g, "")
      // Its links home are written for a site of its own.
      .replace(/href="\/(#[^"]*)?"/g, `href="/apps/${id}/index.html$1"`)
      .replace(/href="\/dojo\.html/g, `href="/apps/${id}/dojo.html`)
      .replace(/\.href=`\/`/g, `.href=\`/apps/${id}/index.html\``));
  }
}

/** Points "/file" at the app's own folder, for an app written to sit at the top of a site. */
function fromTopOfSite(id, out) {
  const own = files(out).map(path => relative(out, path).split(sep).join("/"));
  for (const path of files(out).filter(p => /\.(html|js|css)$/.test(p))) {
    let text = readFileSync(path, "utf8");
    for (const name of own) {
      for (const quote of [`"`, `'`, "`", "("]) text = text.replaceAll(`${quote}/${name}`, `${quote}/apps/${id}/${name}`);
    }
    writeFileSync(path, text);
  }
}

/** Standalone pages without a tab icon would otherwise request the missing /favicon.ico. */
function shelfIcon(_id, out) {
  for (const page of files(out).filter(path => path.endsWith(".html"))) {
    edit(page, [["<head>", '<head>\n<link rel="icon" href="/icon1.svg" type="image/svg+xml">']]);
  }
}

const APPS = {
  "ml-recall":        [copy("AWS Flashcards/public"), awsDeckOnly],
  "code-ninja":       [vite("Code Ninja"), publicNinja],
  "pattern-primers":  [vite("Code Pattern Primers"), duckdbFromCdn("Code Pattern Primers")],
  "dbt-reps":         [vite("dbt-project"), duckdbFromCdn("dbt-project")],
  "how-things-work":  [vite("HTW")],
  "sleep-voyager":    [vite("Sleep Voyager")],
  "math-primers":     [copy("Math Primers", [["Math-Primers.html", "index.html"]])],
  "mathlab":          [copy("MathLab/dist", [["index.html"], ["foundations"], ["vectors"], ["regression"], ["gradient"], ["backprop-stories"]]), shelfIcon],
  "agentic-discipline": [copy("Agentic Discipline/dist", [["index.html"]]), shelfIcon],
  "aws-toolkit":      [copy("toolkit/toolkit-aws/dist", [["index.html"]]), shelfIcon],
  "interactive-graphs": [copy("Smexeos/Loop-Lab", [["Interactive-Graphs.html", "index.html"]]), shelfIcon],
  "ml-field-guides":  [copy("Concepts", [["index.html"], ["clustering.html"], ["distance.html"], ["linear.html"], ["trees.html"], ["shared"]])],
  "dosage":           [copy("Dosage/public"), fromTopOfSite],
};

const asked = process.argv.slice(2);
const unknown = asked.filter(id => !(id in APPS));
if (unknown.length > 0) throw new Error(`No such app: ${unknown.join(", ")}. Known: ${Object.keys(APPS).join(", ")}`);

for (const id of asked.length > 0 ? asked : Object.keys(APPS)) {
  const out = join(OUT, id);
  rmSync(out, { recursive: true, force: true });
  try {
    for (const step of APPS[id]) await step(id, out);
  } catch (error) {
    // A half-finished copy may still hold what a later step was to take out.
    rmSync(out, { recursive: true, force: true });
    throw error;
  }
  const bytes = files(out).reduce((sum, path) => sum + statSync(path).size, 0);
  console.log(`${id}: ${files(out).length} files, ${(bytes / 1e6).toFixed(1)} MB`);
}
