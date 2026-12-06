#!/usr/bin/env node
// Checks the 7 source manifests and the packed tarballs in .release/ before publishing.
// Usage (from repo root): node .agents/skills/prepare-publish/scripts/check-release.mjs
// Exits 1 on any problem. Never publishes anything.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const MANIFESTS = {
  "@busly/core": "packages/core/package.json",
  "@busly/events": "packages/events/package.json",
  "@busly/js": "packages/js-adapter/package.json",
  "@busly/react": "packages/react/package.json",
  "@busly/zustand": "packages/zustand/package.json",
  "@busly/angular": "packages/ngx-adapter/projects/busly/ngx-adapter/package.json",
  "@busly/ngrx": "packages/ngx-adapter/projects/busly/ngx-signals/package.json",
};
const ORDER = Object.keys(MANIFESTS);
const errors = [];
const fail = (msg) => errors.push(msg);

const tgzName = (name, v) => `.release/${name.replace("@", "").replace("/", "-")}-${v}.tgz`;
const tar = (args) => execFileSync("tar", args, { encoding: "utf8" });

// Caret range check, enough for our own ^X.Y.Z ranges.
const parse = (v) => v.split(".").map(Number);
function satisfiesCaret(range, version) {
  if (!range.startsWith("^")) return false;
  const [bM, bm, bp] = parse(range.slice(1));
  const [M, m, p] = parse(version);
  if (M !== bM) return false;
  if (bM === 0 && m !== bm) return false;
  return m > bm || (m === bm && p >= bp);
}

// 1. Source manifests: one shared version.
const src = Object.fromEntries(ORDER.map((n) => [n, JSON.parse(readFileSync(MANIFESTS[n], "utf8"))]));
const versions = new Set(ORDER.map((n) => src[n].version));
if (versions.size !== 1) fail(`versions differ: ${ORDER.map((n) => `${n}@${src[n].version}`).join(", ")}`);
const version = src["@busly/core"].version;

for (const name of ORDER) {
  const m = src[name];
  if (m.name !== name) fail(`${MANIFESTS[name]}: name is ${m.name}, expected ${name}`);
  if (m.publishConfig?.access !== "public") fail(`${name}: publishConfig.access must be "public"`);
  if (m.license !== "MIT") fail(`${name}: license must be MIT`);
  if (!m.repository?.directory) fail(`${name}: repository.directory missing`);
  if (Object.keys(m.dependencies ?? {}).some((d) => d.startsWith("@busly/")))
    fail(`${name}: @busly/* must be peerDependencies, not dependencies (single core per page)`);
}

// 2. Version not already on npm.
for (const name of ORDER) {
  try {
    const out = execFileSync("npm", ["view", `${name}@${version}`, "version"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (out) fail(`${name}@${version} is already published: bump the version`);
  } catch {
    // E404: not published yet, which is what we want.
  }
}

// 3. Tarballs.
for (const name of ORDER) {
  const file = tgzName(name, version);
  if (!existsSync(file)) {
    fail(`missing tarball ${file}: run pnpm release:pack`);
    continue;
  }
  const files = tar(["-tzf", file]).split("\n").filter(Boolean).map((f) => f.replace(/^package\//, ""));
  for (const req of ["package.json", "README.md", "LICENSE"]) if (!files.includes(req)) fail(`${file}: missing ${req}`);
  const bad = files.filter((f) => /\.tsbuildinfo$|\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)(test|node_modules)\//.test(f));
  if (bad.length) fail(`${file}: unwanted files: ${bad.join(", ")}`);
  if (!files.some((f) => /\.(m?js)$/.test(f))) fail(`${file}: no JavaScript output (build missing?)`);

  const raw = tar(["-xzOf", file, "package/package.json"]);
  if (raw.includes("workspace:")) fail(`${file}: packed package.json still contains workspace: ranges`);
  const p = JSON.parse(raw);
  if (p.version !== version) fail(`${file}: packed version ${p.version}, expected ${version}`);
  for (const [dep, range] of Object.entries(p.peerDependencies ?? {})) {
    if (dep.startsWith("@busly/") && !satisfiesCaret(range, version))
      fail(`${file}: peer ${dep}@${range} does not accept ${version}`);
  }
  for (const s of ["preinstall", "install", "postinstall"]) if (p.scripts?.[s]) fail(`${file}: has ${s} script`);
}

if (errors.length) {
  console.error(`check-release: ${errors.length} problem(s)\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`check-release: OK, version ${version}`);
console.log(ORDER.map((n) => tgzName(n, version)).join("\n"));
