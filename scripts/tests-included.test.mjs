import assert from "node:assert/strict";
import { test } from "node:test";
import { changedFiles, verdict } from "./tests-included.mjs";

const PAGE = "apps/web/src/app/jobs/page.tsx";

test("code without a test fails and names the file", () => {
  assert.match(verdict([PAGE, "README.md"]), /apps\/web\/src\/app\/jobs\/page\.tsx/);
});

test("code with a unit or browser test passes", () => {
  assert.equal(verdict([PAGE, "apps/web/src/lib/locale.test.ts"]), null);
  assert.equal(verdict([PAGE, "apps/web/e2e/public.spec.ts"]), null);
});

test("docs, config and images alone need no test", () => {
  assert.equal(verdict(["docs/a.md", "pnpm-lock.yaml", ".github/workflows/ci.yml", "apps/web/public/images/a.png", "apps/web/next-env.d.ts"]), null);
});

test("the label skips the rule, other labels don't", () => {
  assert.equal(verdict([PAGE], ["no-tests-needed"]), null);
  assert.notEqual(verdict([PAGE], ["bug"]), null);
});

test("deleting a test doesn't count as including one", () => {
  const files = changedFiles("M\tscripts/a.mjs\nD\tscripts/a.test.mjs\n");
  assert.deepEqual(files, ["scripts/a.mjs"]);
  assert.notEqual(verdict(files), null);
  assert.equal(verdict(changedFiles("M\tscripts/a.mjs\nA\tscripts/a.test.mjs\n")), null);
});
