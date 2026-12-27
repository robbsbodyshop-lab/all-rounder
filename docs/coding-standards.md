# Coding standards

Repo-specific engineering rules. Where a rule can be enforced by `scripts/check.mjs`, it is,
and the rule says so. Prefer adding a check over adding a sentence here.

## Architecture

- **One app = one self-contained HTML file** with inline CSS and JS. No build step, bundler,
  framework or package manager ([ADR 0001](adr/0001-single-file-no-build-apps.md)).
  Changing this needs a new ADR.
- **Third-party code comes from a pinned CDN URL** (exact version, never `@latest`).
  Current pins: Firebase compat SDK `10.14.1`, three.js `0.160.0`.
  All pages that use Firebase must load the **same** SDK version *(enforced)*.
- **Keep each app's sections grouped** under the existing banner comments
  (`// ═══ SECTION` in `index.html`, `/* Section */` in the pendant tool). Put new code in the
  section it belongs to, or add a new banner. Don't append unrelated code at the end of the file.
- **Pure logic stays pure.** Date and interval math (`addInterval`, `taskStatus`), program
  resolution (`getProgram`) and geometry (`douglasPeucker`, `chaikinSmooth`) don't touch the
  DOM or storage. Keep it that way so they can be tested in Node.

## JavaScript

- Vanilla ES2020+ in the browser. No transpilation, so only use syntax that current
  Safari on iOS supports. The workout tracker and Upkeep are used on iPhones.
- **No duplicate top-level `function` declarations in a page** *(enforced)*. In sloppy-mode
  scripts the later one silently replaces the earlier one.
- **Every inline script must parse** *(enforced)*: classic scripts, `type="module"` and
  `type="importmap"` JSON.
- Banned: `eval`, `new Function`, `document.write`, `with`.
- Prefer `const`, then `let`. Don't add new `var` (some older code still uses it).

## Rendering and untrusted data (security)

Profile, item, task and note text can be written by anyone who can reach the Firebase
database, because the rules are open ([ADR 0002](adr/0002-firebase-rtdb-with-local-cache.md)).
**Treat everything read from Firebase or `localStorage` as untrusted.**

- Escape all of it with `escapeHtml()` before putting it into `innerHTML`, including
  attribute values. It handles `& < > " '`. Each app defines its own: in `index.html` it is
  under the `HTML ESCAPING` banner. Replacing only `<` is not enough.
- **Never build an inline event handler from a value** *(enforced)*
  (`onclick="selectProfile('${id}')"`, or `'... onclick="go(' + x + ')"'`). `escapeHtml()`
  doesn't help here, because the browser decodes `&#39;` back to `'` before it runs handler
  code. Put the value in a `data-*` attribute (escaped) and read it in a delegated handler,
  as `renderProfileCards()` and `renderManageAccounts()` do. The checker allows only
  `Number(...)` and numeric literals, for example `toggleDay(' + Number(i) + ')`.
- Never put a stored value into a `style` attribute unvalidated. Profile accents go through
  `safeAccent()`, which allows only `#rrggbb`.
- Prefer `textContent` when no markup is needed.
- User-supplied strings used as Firebase keys go through `sanitizeKey()` (it strips `. # $ / [ ]`).

## Data and sync

- **Stored data shapes are a one-way door.** Firebase data is shared across devices and family
  members. Old clients and old data must keep working:
  - Add fields with defaults, and normalize on read (see `loadUserData()` and
    `normalizeProfiles()` in `index.html`).
  - Never rename or delete a stored key without a migration plus an ADR.
- **Page load never overwrites or deletes shared data.** A device with a stale cache would
  otherwise overwrite everyone's data just by being opened. The only write allowed at load is
  creating a record that doesn't exist yet: `loadUserData()` seeds an empty
  `allRounder/users/<id>` ([ADR 0004](adr/0004-normalize-profiles-on-read.md)).
- **Write one record at a time.** Never `set()` a whole shared collection from this device's
  copy, which may be days old. Profiles are saved one account at a time by `saveProfile(uid)`.
- When a close or reset function clears shared UI state (`pendingUser`, `editingUserId`), copy
  what you still need into a local variable before you call it. `submitPin()` and `editUser()`
  both lost their profile ID this way.
- Each app writes only under its own Firebase path (`allRounder`, `upkeepMaintenance`).
- Every write goes through the app's save function, which updates the local cache and then
  Firebase: `save()` for a profile's training state (it also updates the sync indicator),
  `saveProfile(uid)` for an account.

## UI

- Mobile-first, tested at 390–430 px wide (iPhone 16 class). Touch targets at least 44 px.
  Use `dvh` units and respect `viewport-fit=cover` safe areas.
- Keep `:focus-visible` styles and `prefers-reduced-motion` handling. Interactive `div`s need
  `role`, `tabindex` and keyboard handlers. Prefer real `<button>`s.
- Use the canonical terms from [glossary.md](glossary.md) in UI copy.

## Verification (definition of done)

1. `node scripts/check.mjs`: every page parses, with no duplicate functions and consistent pins.
2. `node --test scripts/check.test.mjs`: the checker's own tests pass.
3. Load each changed page in headless Chromium (Playwright is preinstalled in cloud sessions).
   Require **zero `pageerror` events** and no console errors other than blocked CDN loads,
   then exercise the changed flow. With no Firebase access, the apps fall back to the local
   cache, and that path must work too.
   *Sandbox caveat (seen 2026-12-06):* the cloud session's network proxy blocked
   `www.gstatic.com` (Firebase SDK) and `unpkg.com` (three.js). The workout tracker and
   Upkeep then run on the local cache only, and the pendant tool cannot build or preview
   anything. If that happens, state it in the verification evidence and list the flows a
   human must test on a real device. Never report a flow as verified when it couldn't run.
4. Report the exact commands and results in the Merge Danger summary (see `CLAUDE.md`).
