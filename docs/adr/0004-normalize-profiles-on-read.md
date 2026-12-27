# 0004. Normalize stored profiles on read; save them one account at a time

- **Status:** Proposed
- **Date:** 2026-12-27

## Context

Until March 2026 the workout tracker had exactly two profiles, stored as
`{ user1: { name, pin }, user2: { name, pin } }` in `localStorage['ar_profiles']` and Firebase
`allRounder/config/profiles`. The multi-profile rewrite (52aa863) added `programType` and
`accent`, kept the IDs `user1`/`user2` for the original two profiles, and added
`migrateProfiles()` to upgrade the old format.

Two things deleted accounts for the whole family:

1. `migrateProfiles()` ran on **every** page load and decided "old format" from the presence of
   the `user1`/`user2` keys, which modern data still has. Each load rebuilt the list as only
   `user1`/`user2`, reset their program and accent, and wrote that to Firebase. A device with a
   cached copy deleted every account added since, just by being opened.
2. `saveProfiles()` wrote the **whole** list with `set()`, from this device's copy, which is
   read only at page load. A phone left open or offline since before another device added an
   account deleted that account the next time it added, edited or deleted one.

## Decision

- Profiles are normalized **every time they are read**, from the cache or from Firebase, by
  `normalizeProfiles()` in `index.html`. It fills in missing fields with the same defaults the
  migration used (`user1`: Viada and cyan, `user2`: Scoliosis program and coral) and keeps every
  profile ID. A valid stored `programType` or `accent` is never changed. An invalid accent is
  shown as the default (`safeAccent()`), and is only written back if someone edits that account.
- **Loading never writes profiles.** `migrateProfiles()` is removed.
- **Profiles are saved one account at a time.** `saveProfile(uid)` sets
  `allRounder/config/profiles/<uid>`, or removes it if the account was deleted.
- No stored key, shape or path changes.

## Consequences

- Old two-profile data still works, with the same result as before, without being rewritten.
- A device with a stale or offline copy can no longer delete or overwrite other accounts. Two
  devices editing the **same** account at once: the last save wins for that account.
- Firebase may keep old-format profiles (no `programType`) until someone edits them. Every reader
  must therefore go through `normalizeProfiles()`, which both read paths do.
- A device's account list refreshes only at page load, so an account added elsewhere appears
  after a reload. Nothing is lost in the meantime.
- Until every device loads the new page, an old copy still runs the old migration when it is
  opened. After deploying, reload the app on every device.
- Reverting this is **not** free. It restores the destructive migration, which would then delete
  every account added after this change on the next page load. Fix forward instead.
- Revisit if the profile shape ever needs a real migration (a renamed or removed field). That
  needs a versioned, write-once migration and its own ADR, not a check that runs on every load.
