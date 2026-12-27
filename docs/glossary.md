# Glossary

Canonical domain language for this repo. Use these exact terms in UI copy, code, Firebase
paths, commit messages and specs. When a new concept appears, add it here in the same change.

Each app has its own vocabulary; the same English word can mean different things across apps
(see [Collisions](#cross-app-collisions)). Qualify with the app name when it is ambiguous.

---

## Shared (all apps that sync)

| Term | Meaning | In code |
|---|---|---|
| **Sync indicator** | Header badge showing `Syncing…` / `Synced` / `Offline`. | `showSync(status)` in `index.html` and `maintenance.html` |
| **Local cache** | The `localStorage` copy of an app's data; the app works from it when Firebase is unreachable. | keys `ar_*`, `upkeep_maintenance_data_v1` |
| **Firebase path** | Top-level node in the shared Realtime Database that one app owns. | `allRounder` (workout), `upkeepMaintenance` (Upkeep). See [ADR 0002](adr/0002-firebase-rtdb-with-local-cache.md) |

## Workout tracker (`index.html`)

| Term | Meaning | In code |
|---|---|---|
| **Profile** | One person using the tracker: name, optional PIN, accent color, profile program. Stored for all devices. | `profiles[profileId]`, Firebase `allRounder/config/profiles` |
| **Profile ID** | Stable key for a profile. Legacy profiles are `user1` / `user2`; new ones are `user_<ts>_<rand>`. | variable often named `uid` (see collisions), `currentUser` |
| **PIN** | Optional 4-digit code shown before entering a profile. UI separation only, **not** security (see ADR 0002). | `profile.pin` |
| **Accent** | Per-profile theme color. | `profile.accent`, `ACCENT_POOL` |
| **Program** | The training plan currently in effect for a profile, e.g. Viada, J3U / Wenning, Untamed Run & Lift, Scoliosis, BBM variants. Resolved by `getProgram()`. | `PROGRAM_LABELS` holds display names |
| **Profile program** | The program chosen for a profile in Manage Accounts. | `profile.programType` |
| **Program toggle** | In-tracker switch between Viada / J3U / Untamed. Only applies when the profile program is `viada`. | `S.husbandProgram`, `setHusbandProgram()` |
| **Program state** | All per-profile progress data. | `S`, Firebase `allRounder/users/<profileId>`, cache `ar_state_<profileId>` |
| **Week** | Current week number within the program (1…`totalWeeks`). | `S.week`, `getTotalWeeks()` |
| **Mode** | `standard` or `deload` (UI: "Taper/Deload"). Selects which day list of a program is used. Forced to `standard` for Scoliosis and BBM programs. | `S.mode`, `setMode()` |
| **Day** | One entry in a program's 7-day schedule, with a `type` of `strength`, `endurance`, `both` or `rest`. | `program.standard[i]`, `currentDay` |
| **Completion mark** | Whether a day is done for a week. | `S.completed["<week>-<dayIndex>"]` |
| **Builder** | Per-day form for picking exercises and recording loads/notes. | `BUILDER*` config, values in `S.builders["<week>-<dayIndex>"]` |
| **Log entry** | One finished session in the history list (`date`, `session`, `week`, `mode`, `note`). | `S.log` (newest first) |
| **Week notes** | Free-text notes for one week. | `S.notes[week]` |
| **Exercise library** | Reference list of exercises by category (Viada Chapter 9). | `EX` |
| **Prescription** | Default sets/reps/intensity text for a builder slot. | `PRESC` |
| **Scoliosis phase** | One block of the Scoliosis program (Foundation, Loading, Volume Peak, Intensification, Peak & Test). Not the same as Mode. | `WIFE_PHASES` |

## Upkeep (`maintenance.html`)

| Term | Meaning | In code |
|---|---|---|
| **Item** | Something owned that needs upkeep (car, sauna, firearm…). | `DATA.items[]` |
| **Category** | One of `vehicle`, `home`, `firearm`, `appliance`, `recreation`, `other`. | `CATEGORIES` |
| **Task** | A recurring maintenance job on an item. | `item.tasks[]` |
| **Interval** | How often a task recurs: `intervalValue` + `intervalUnit` (`days`/`weeks`/`months`/`years`). | `addInterval()`, `fmtInterval()` |
| **Last done** | Date (ISO `YYYY-MM-DD`) the task was last completed. | `task.lastDone` |
| **Due date** | `lastDone` (or creation date) + interval. | `nextDueDate(task)` |
| **Due status** | `overdue` (past due), `soon` (due within 7 days), `ok`. UI groups: Overdue / Due Soon / Upcoming. | `taskStatus(task)` |
| **History** | Past completion dates of a task. | `task.history[]` |
| **Mark done** | Records completion today and pushes to history. | `markTaskDone()` |

## Mascot Pendant Optimizer (`mascot-pendant-optimizer.html`)

| Term | Meaning | In code |
|---|---|---|
| **Mask** | Per-pixel foreground/background decision for the uploaded image (alpha or chroma key). | `buildMask()` |
| **Background colors** | Colors treated as background when the image has no alpha; picked automatically or by eyedropper. | `state.bgColors` |
| **Component** | A connected foreground region of the mask, after small-speckle removal. | `labelComponents()` |
| **Loop** | A traced closed outline of a component (outer boundary or hole). | `traceComponentLoops()` |
| **Mode** | `plate` (backing plate + relief) or silhouette cutout. | `state.mode` |
| **Plate / Relief** | The flat backing and the raised mascot on top of it. Exported as one STL or as two aligned STLs. | `plateThick`, `reliefThick` |
| **Two-tone export** | Separate `pendant-plate.stl` / `pendant-relief.stl` at the same origin, for two AMS filaments. | `exportGroupSTL()` |
| **Bail** | The ring that the chain passes through. | `ringShape()` |
| **Print notes** | Exported text file of recommended Bambu Studio settings. | `buildPrintNotes()` |

---

## Known naming mismatches

These conflict with the canonical terms above. Don't spread them into new code. When you
touch the surrounding code, propose an aligned name. Renaming a **stored** key needs a
migration and an ADR because the data lives in a shared database.

| Where | Current name | Problem | Canonical term |
|---|---|---|---|
| `index.html` profile data | `programType: 'wife'` | Displayed as "Scoliosis". Ties a program to a person's role. Stored value. | Scoliosis program (`scoliosis`) |
| `index.html` program state | `S.husbandProgram`, `setHusbandProgram()` | Applies to any profile whose profile program is Viada, not just "husband". Stored key. | Program toggle |
| `index.html` constants | `wifeProgram`, `WIFE_*`, `HUSBAND_*_DROPDOWN` | Same role-based naming for program data. Code only, so it's safe to rename. | `SCOLIOSIS_*`, `VIADA_*` |
| `index.html` / README | "standard/deload phases" | Code calls this **Mode**; "phase" is reserved for Scoliosis phases. | Mode |
| `index.html` | `uid` variables | Means **Profile ID** here, but means "generate a random ID" in `maintenance.html`. | `profileId` |
| `index.html` UI strings | "Account", "crew", "user" | Same concept as Profile. | Profile |

## Cross-app collisions

- **Mode** means standard/deload in the workout tracker and plate/silhouette in the pendant tool.
- **`uid`** means a profile ID in `index.html` and an ID generator function in `maintenance.html`.
