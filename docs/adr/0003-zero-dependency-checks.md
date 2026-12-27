# 0003. Deterministic checks with Node built-ins only

- **Status:** Accepted
- **Date:** 2026-12-06

## Context

The repo had no tests, linter, type checker or CI. Agents and people edit 1,000–2,600-line
HTML files by hand. Typical silent breakages are a syntax error that blanks the whole app, a
second top-level `function` with the same name that silently replaces the first, and pages
drifting to different Firebase SDK versions. We wanted these caught by a machine, not by a
written reminder. Adding an npm toolchain (ESLint, a test runner, a `package.json`) would
contradict [ADR 0001](0001-single-file-no-build-apps.md) and add upkeep.

## Decision

`scripts/check.mjs` uses only Node built-ins (`node:vm`, `node --check`, `node:test`). It runs
in three places:

1. **Locally and by agents:** `node scripts/check.mjs` and `node --test scripts/check.test.mjs`.
2. **In Claude Code:** a `PostToolUse` hook in `.claude/settings.json` runs it after any edit to
   an `.html` or `.js` file. Problems are reported back to Claude right away (exit code 2).
3. **In CI:** `.github/workflows/check.yml` runs it on pushes and pull requests.

## Consequences

- No `node_modules`, no lockfile, nothing to update. Needs Node 20 or newer.
- Catches parse errors, duplicate top-level functions, invalid import maps, Firebase SDK
  drift, and inline event handlers built from values (a stored-XSS shape). These are
  pattern checks, not a parser: `setAttribute('onclick', …)` or unescaped `innerHTML` text
  are not caught. It does **not** catch runtime errors, type errors or style. Those still need a
  browser check (see `docs/coding-standards.md`, "Verification").
- New rules go into `checkHtml()` with a test in `scripts/check.test.mjs`.
- Revisit if we need real linting (for example, banning `innerHTML` with unescaped data). At
  that point ESLint in CI only, with no build step for the apps, is the likely next step, and
  it would need its own ADR.
