# Specs

A spec is written when work is too big for one clean session (about 150k tokens) or touches
more than one app or module. Create one with the `spec` trigger (`/spec`). Name it
`docs/specs/<feature>.md`.

Each ticket must be completable in **one fresh session** and verifiable on its own. Tickets
that don't share files can run in parallel in separate sessions or `git worktree` branches.

## Template

```markdown
# Spec: <feature>

- **Status:** Draft | Approved | In progress | Done
- **Date:** YYYY-MM-DD
- **Grill summary:** <link or "inline below">

## Goal
One paragraph: who it is for, what changes for them, how we'll know it worked.

## Non-goals
- <explicitly out of scope>

## Domain terms
New or changed terms. Add them to docs/glossary.md in ticket 1.

## Module boundaries
Which app files and sections (banner comments) change, and the public functions that
other code calls. Note any stored data shape changes. Those are one-way doors and need an ADR.

## Acceptance criteria
- [ ] <observable behavior, testable in the browser or by scripts/check.mjs>

## Tickets
### T1: <title>
- **Scope:** <files / sections>
- **Depends on:** none | T<n>
- **Parallel-safe with:** T<n> | none
- **Done when:** <acceptance criteria subset + verification commands>
```
