# 0002. Firebase Realtime Database with open rules and a local cache

- **Status:** Accepted (recorded retroactively, 2026-12-06. Reasons inferred from the README and code. Owner to confirm.)
- **Date:** 2026-12-06

## Context

The workout tracker is used by a household on separate phones and must sync between them.
Upkeep is shared by the family. Both must keep working offline (for example, in a gym with
poor signal). There is no server to run.

## Decision

- Both apps use one Firebase project (`all-rounder-tracker`) and its Realtime Database through
  the compat SDK. Each app owns one top-level path: `allRounder` for the workout tracker,
  `upkeepMaintenance` for Upkeep.
- Every write updates a `localStorage` cache first and then Firebase. Reads fall back to the
  cache when Firebase is unreachable.
- Database rules allow open `.read`/`.write` on both paths. There is no Firebase
  Authentication. The optional profile PIN only separates profiles in the UI.

## Consequences

- No backend, no login, and instant sync across devices.
- **Anyone who knows the database URL can read and write all data**, including profile PINs,
  which are stored in plain text. The database URL is in the public page source. This is a
  known, accepted risk for a private family app. It also means stored data must be treated as
  untrusted when rendered (see `docs/coding-standards.md`, "Rendering and untrusted data").
- The Firebase web `apiKey` in the source identifies the project. Firebase web API keys are
  not secrets on their own, but here they are the only barrier, so access depends on the rules.
- Stored data shapes are effectively public API. Changing them needs a migration and a new ADR.
- Writes are last-writer-wins on whole nodes (`set()` of the full state), so concurrent edits
  from two devices can overwrite each other.
- Revisit if the app gets users outside the household, stores anything sensitive, or if the
  overwrites become a real problem. Adding Firebase Authentication with per-user rules would
  supersede this ADR.
