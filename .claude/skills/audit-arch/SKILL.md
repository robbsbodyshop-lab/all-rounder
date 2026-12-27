---
name: audit-arch
description: Architecture audit. Uses recent git hotspots to find shallow modules, duplicated logic and brittle or missing tests, then proposes deep-module refactors ranked by impact. Read-only; changes nothing. Use when the user types "audit-arch" or "/audit-arch".
---

# Architecture audit

Read-only. Propose changes; don't make them.

## 1. Find hotspots (section level, because files are monoliths)

- File churn: `git log --since='6 months ago' --name-only --format= | sort | uniq -c | sort -rn`.
- Section churn inside a big file: list its banners (`grep -n '^//  [A-Z]' index.html`), then
  `git log --since='6 months ago' -p --format= -- index.html | grep '^@@'` and map the hunk
  line ranges to banner sections. Count changes per section.
- Fix churn: `git log --oneline --since='6 months ago' | grep -iE 'fix|bug|broken|hang'`. Which
  sections do fixes keep landing in?

Read only the top 3–5 hotspot sections. Don't read whole files.

## 2. Look for these problems

- **Duplication:** the same block in several places, for example state normalization repeated
  across load and listener paths, or the Firebase config and sync indicator copied between apps.
- **Shallow modules:** many tiny functions that each expose one internal detail (for example
  several `isX()` checks re-deriving the same thing), callers that must know internals, or
  logic split across distant sections.
- **Mixed concerns:** pure logic (date math, program resolution, geometry) tangled with DOM or
  storage, so it can't be tested in Node.
- **Naming drift:** terms that conflict with `docs/glossary.md` (check "Known naming mismatches").
- **Tests:** what in the hotspots has no automated check at all, and which existing tests
  are tied to implementation details.
- **Security-shaped design flaws:** rendering paths that make escaping easy to forget.

## 3. Report

A table ranked by **impact = (churn or bug frequency) × (how much the fix simplifies future
changes) ÷ effort**:

| Rank | Area (`file` › section) | Problem | Proposed deep module (interface) | Effort | Reversibility |

Then, for the top 3: the proposed public interface (function signatures), what it hides, how
it becomes testable in Node, and the first ticket. Note which need an ADR (anything that
touches stored data). Offer to save the report to `docs/audits/<YYYY-MM-DD>.md` or turn an item
into a spec.
