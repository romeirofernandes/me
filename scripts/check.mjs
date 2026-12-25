// Lints, tests and builds only what changed since origin/main, including
// uncommitted files: node scripts/check.mjs [--all] [--no-build]
import { execFileSync, spawn } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const flags = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
const [base] = git("merge-base", "origin/main", "HEAD");
const changed = [...git("diff", "--name-only", base), ...git("ls-files", "--others", "--exclude-standard")];
const touches = (...folders) => flags.includes("--all") || changed.some((file) => folders.some((folder) => file.startsWith(folder)));

const jobs = [];
const add = (name, folder, ...args) => jobs.push({ name, folder, args });
const eslint = ["node_modules/eslint/bin/eslint.js", ".", "--cache", "--cache-location", "node_modules/.cache/eslint/"];
const build = ["node_modules/vite/bin/vite.js", "build", "--logLevel", "warn"];

for (const site of ["frontend", "blog"]) {
  if (!touches(site + "/")) continue;
  add(site + " lint", site, ...eslint);
  if (!flags.includes("--no-build")) add(site + " build", site, ...build);
}
if (touches("frontend/field/", "frontend/maverick/"))
  add("frontend tests", "frontend", "--test", ...globSync("{field,maverick}/**/*.test.js", { cwd: root + "frontend" }));
// The Worker runs flight, wire and seating code from the frontend.
if (touches("maverick-worker/", "frontend/field/", "frontend/maverick/room/"))
  add("worker tests", "maverick-worker", "--test", ...globSync("test/*.test.js", { cwd: root + "maverick-worker" }));

const run = ({ name, folder, args }) => new Promise((done) => {
  const start = performance.now();
  const child = spawn(process.execPath, args, { cwd: root + folder });
  let output = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (text) => { output += text; });
  child.on("close", (code) => {
    console.log(`${code ? "FAIL" : "ok"}  ${name}  ${((performance.now() - start) / 1000).toFixed(1)}s`);
    if (code) console.log(output);
    done(code === 0);
  });
});

if (!jobs.length) console.log("Nothing to check.");
const results = await Promise.all(jobs.map(run));
if (results.includes(false)) process.exitCode = 1;
