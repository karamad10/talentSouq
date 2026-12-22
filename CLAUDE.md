# TalentSouq website: house rules

## Every pull request ships with tests

Any PR or feature that changes code also adds or updates a test that would fail without the change. CI enforces it with the `tests-included` check (`scripts/tests-included.mjs`).

- Logic and helpers: a vitest `*.test.ts(x)` beside the code.
- Pages, flows, headers: Playwright in `apps/web/e2e/`.

Docs, config and images alone need no test. If a code change truly can't be tested, add the `no-tests-needed` label and say why in the PR.
