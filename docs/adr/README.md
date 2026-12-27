# Architectural Decision Records

Short records of **hard-to-reverse** decisions and *why* they were made. Respect accepted ADRs.
To change one, write a new ADR that supersedes it. Don't edit history.

Write a new ADR when a change:
- changes a stored data shape, Firebase path or security rule,
- adds a build step, dependency, framework or new external service,
- changes how apps share code or data,
- or is otherwise expensive to undo.

Copy [`0000-template.md`](0000-template.md) to the next number. Keep it under a page.

| # | Title | Status |
|---|---|---|
| [0001](0001-single-file-no-build-apps.md) | Each app is a single self-contained HTML file | Accepted (recorded retroactively) |
| [0002](0002-firebase-rtdb-with-local-cache.md) | Firebase Realtime Database with open rules and a local cache | Accepted (recorded retroactively) |
| [0003](0003-zero-dependency-checks.md) | Deterministic checks with Node built-ins only | Accepted |
| [0004](0004-normalize-profiles-on-read.md) | Normalize stored profiles on read; save them one account at a time | Proposed |
