# 0001. Each app is a single self-contained HTML file

- **Status:** Accepted (recorded retroactively, 2026-12-06. Reasons inferred from the README and code. Owner to confirm.)
- **Date:** 2026-12-06

## Context

The repo hosts three unrelated personal tools: the workout tracker (`index.html`), Upkeep
(`maintenance.html`) and the Mascot Pendant Optimizer (`mascot-pendant-optimizer.html`). They
are deployed by serving the repo root from GitHub Pages, and some are opened directly from disk.

## Decision

Each app is one HTML file with inline CSS and JS. There is no build step, bundler, framework
or package manager. Third-party libraries load from pinned CDN URLs (Firebase compat SDK, and
three.js through an import map).

## Consequences

- Deploying is just pushing to the branch Pages serves. Any file can be opened locally with
  no tooling.
- Files get large (`index.html` is about 2,600 lines, around 60k tokens), so agents must read
  them by section rather than whole. See `CLAUDE.md`.
- No shared code between apps. The Firebase config and sync-indicator code are duplicated in
  `index.html` and `maintenance.html`.
- No compiler or type checker. Basic safety comes from `scripts/check.mjs` ([ADR 0003](0003-zero-dependency-checks.md)).
- Revisit if shared code between apps grows, if the files become hard to change safely, or if
  we want typed code. A build step would supersede this ADR.
