---
name: merge-review
description: Phase 4 adversarial pre-merge review of the current branch or uncommitted changes, on three axes (spec, standards, security), ending in the Merge Danger summary from CLAUDE.md. Use when the user types "review" or "/merge-review", or before declaring any change ready to merge.
---

# Merge review

Try to prove the change is **not** ready. Report only what you can point to in the diff or by
running something. Mark guesses as guesses.

## 1. Establish the change set

- `git fetch origin master` (fall back to the local branch), then
  `git diff --stat origin/master...HEAD` and `git status --short`. Review committed **and**
  uncommitted changes.
- Find the intent: the spec in `docs/specs/`, the PR description, or the agreed plan in this
  conversation. If there is none, say the spec review is against the stated request only.

## 2. Verify (run it, don't assume)

- `node --test scripts/check.test.mjs` and `node scripts/check.mjs`.
- Load every changed page in headless Chromium (Playwright). Record console errors. Exercise
  the changed flow once, with Firebase unreachable (local-cache path) if the change touches
  sync.
- Capture the exact commands and output for the summary.

## 3. Review three axes

**Spec.** Is every requirement and acceptance criterion met? Is anything added that nobody
asked for? Is anything silently dropped?

**Standards.** Check against `docs/coding-standards.md`, `docs/glossary.md` (new names use
canonical terms, no listed mismatch spread further) and `docs/adr/` (no accepted decision
broken without a superseding ADR). Was code placed in the right banner section? Is logic
duplicated where a helper already exists?

**Security.** Highest rigor for anything that renders or writes stored data. Firebase rules
are open, so stored data is attacker-controlled:
- Any `innerHTML`, template string or attribute built from profile, item, task, note or
  Firebase data: is it fully escaped (`& < > " '`)? Is it ever placed in an inline handler or
  a `style` attribute?
- User input used as a Firebase key: is it passed through `sanitizeKey()`?
- New stored fields: are they validated and normalized on load? Do old clients still work
  with the new data?
- Secrets: nothing beyond the existing public Firebase web config. Any new CDN script pinned
  to an exact version?
- Data mutation: can this overwrite or delete another profile's or device's data (`set()` on
  a whole node)?

For a Medium or High blast radius, also start one fresh-context reviewer subagent. Give it the
diff and the spec, **not** your conclusions, and merge its confirmed findings into yours.

## 4. Report

Findings first, most severe first. For each: `file:line`, what's wrong, and a concrete failure
scenario. Then the **Merge Danger summary** in the exact format in `CLAUDE.md`. Don't fix
anything during the review. Offer to fix afterwards.
