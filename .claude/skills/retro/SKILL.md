---
name: retro
description: Phase 5 retrospective on the current session or a reviewed PR. Finds where human correction was needed or context was wasted, and proposes environment upgrades ranked deterministic-first (check/test/CI), then memory docs, then architecture. Use when the user types "retro" or "/retro".
---

# Retro

## 1. Gather evidence

Look back over this conversation, plus `git log` and the PR review comments if a PR exists
(`gh api repos/{owner}/{repo}/pulls/{n}/comments`). List concrete moments where:
- the user had to correct, redirect or re-explain something,
- a check, browser run or review caught a bug late (or a bug escaped),
- context was wasted (whole-file reads, re-reading, dead-end exploration),
- a convention was unclear, so you had to guess.

Quote or cite each one briefly. If there were none, say so. Don't invent issues.

## 2. Find the root cause

For each moment, ask: what in the environment would have prevented this, for any agent, next
time?

## 3. Propose upgrades, in priority order

1. **Deterministic:** a new rule in `checkHtml()` (`scripts/check.mjs`) with a test in
   `scripts/check.test.mjs`, a CI step, a hook in `.claude/settings.json`, or a Node-testable
   extraction of pure logic.
2. **Memory:** a precise addition to `docs/coding-standards.md` or `docs/glossary.md`, a new
   ADR, or a sharper instruction in `CLAUDE.md` or a skill. Keep `CLAUDE.md` short, since every
   line costs context in every session.
3. **Architecture:** turn a confusing or shallow area into a deep module (run `/audit-arch`
   for candidates).

For each one: the problem it prevents, the exact change (file and draft text or code), and its
cost. Mark the top 1–3 as recommended.

## 4. Apply only with approval

Ask which ones to apply. Implement the approved ones, run the checks, and summarize using the
Merge Danger format from `CLAUDE.md`.
