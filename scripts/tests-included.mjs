#!/usr/bin/env node
// House rule: every pull request that changes code also adds or changes a test.
//
// Run in CI on pull requests: compares the PR against its base branch and fails
// when code changed but no test did. Docs, config and translations alone don't
// count as code. The label "no-tests-needed" skips it (say why in the PR).
//
//   node scripts/tests-included.mjs <base-ref>        (e.g. origin/main)

import { execFileSync } from "node:child_process";

/** Files that are code: behaviour a test should pin down. */
export function isCode(path) {
  if (isTest(path)) return false;
  if (/\.(md|txt|json|ya?ml|png|jpe?g|svg|lock|snap)$/i.test(path)) return false;
  if (/(^|\/)next-env\.d\.ts$/.test(path)) return false;
  return /^apps\/[^/]+\/.*\.(ts|tsx|js|mjs|css)$/.test(path) || /^packages\/[^/]+\/src\/.*\.(ts|tsx)$/.test(path) || /^scripts\/.*\.(mjs|js|ts|sh)$/.test(path);
}

/** Files that are tests: unit and browser. */
export function isTest(path) {
  return /\.(test|spec)\.(ts|tsx|js|mjs)$/.test(path) || /^apps\/[^/]+\/e2e\//.test(path);
}

/** Changed paths from `git diff --name-status --no-renames`. A deleted test doesn't count as a test. */
export function changedFiles(nameStatus) {
  return nameStatus.split("\n").filter(Boolean).map((line) => line.split("\t"))
    .filter(([status, path]) => !(status === "D" && isTest(path)))
    .map(([, path]) => path);
}

/** null when fine, otherwise the message to print. */
export function verdict(files, labels = []) {
  if (labels.includes("no-tests-needed")) return null;
  const code = files.filter(isCode);
  if (!code.length || files.some(isTest)) return null;
  return [
    "This pull request changes code but no tests:",
    ...code.slice(0, 15).map((f) => `  ${f}`),
    code.length > 15 ? `  …and ${code.length - 15} more` : "",
    "",
    "Add or update a test that would fail without this change",
    "(unit *.test.ts beside the code, or Playwright in apps/web/e2e).",
    "If a test truly makes no sense here, add the label 'no-tests-needed' and say why in the PR.",
  ].filter((l) => l !== "").join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2] ?? "origin/main";
  const files = changedFiles(execFileSync("git", ["diff", "--name-status", "--no-renames", `${base}...HEAD`], { encoding: "utf8" }));
  const labels = (process.env.PR_LABELS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const msg = verdict(files, labels);
  if (msg) { console.error(msg); process.exit(1); }
  console.log(`Tests included (${files.filter(isTest).length} test file(s) changed).`);
}
