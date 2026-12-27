---
name: spec
description: Turn the current discussion (usually a grill summary) into a structured Spec with sized Tickets, saved to docs/specs/<feature>.md. Use when the user types "spec" or "/spec", or when work is too large for one clean session or touches more than one app. Phase 2 of the workflow in CLAUDE.md.
argument-hint: [feature name]
---

# Spec + Tickets

Turn what has been agreed into a Spec that a fresh session can run without this conversation.

## Steps

1. **Collect the decisions.** Use the grill summary or the conversation. If a decision a ticket
   depends on is still open, list it and ask about it. Don't invent an answer.
2. **Check memory.** Read `docs/glossary.md`, `docs/adr/README.md` and `docs/coding-standards.md`.
   Use canonical terms. If the work changes a stored data shape, Firebase path or rules, adds a
   dependency or a build step, include a ticket to write the ADR **first**.
3. **Map module boundaries.** For each app touched, name the banner sections that change (find
   them with grep, don't read whole files) and the functions other code calls. Say which
   stored keys are read or written.
4. **Write `docs/specs/<feature>.md`** using the template in `docs/specs/README.md`. Feature
   name: $ARGUMENTS, or a short kebab-case slug if none was given.
5. **Size the tickets.** Each ticket must fit one fresh session (under about 150k tokens,
   including reading). In this repo:
   - About 20–40k tokens is a ticket inside one banner section of one app.
   - Reading all of `index.html` costs about 60k. A ticket that needs that is too big; split it by section.
   - Every ticket ends with the verification steps from `docs/coding-standards.md`.
   - Order tickets so that each leaves the app working and shippable.
   - Mark which tickets are parallel-safe (no shared files or sections).
6. **Recommend execution.** List the order. Tickets that are parallel-safe can run in separate
   sessions or `git worktree` branches (`git worktree add ../all-rounder-<ticket> -b <branch>`),
   each starting with: "Read docs/specs/<feature>.md and do ticket T<n> only."

## Output

Reply with the file path, a one-line goal, the ticket list (ID, title, depends on, parallel-safe
with), and any open questions. Don't start implementing until the user approves the spec.
