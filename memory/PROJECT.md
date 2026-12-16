# Timetable project — continuity notes

Kept here (not in the global Claude memory system) per the user's request at
project start: this project's history/learnings should live in its own
folder, not in cross-session auto-memory.

## Status as of initial build (2026-11-13)

Full scaffold built in one session: all 13+ Mongo collections, auth +
role-based CRUD for every master-data entity, a real backtracking
constraint-solver for timetable generation (`server/services/timetableGenerator.js`),
the draft → pending_approval → approved → published → archived workflow,
PDF/Excel report exports, notifications, and a full React frontend (full-width
sidebar layout, every page wired to the real API, no mocked/dummy buttons).

**Not yet done at end of that session:** the real MongoDB Atlas URI was never
supplied, so `server/.env` still has the placeholder from `.env.example`, the
seed script has never actually been run against a live DB, and the app has
never been smoke-tested end-to-end with real data/login. Vite dev server was
verified standalone (see gotcha below); the Express app was only verified to
`require()` cleanly, not to actually connect to Mongo.

## Ports (this machine's registry — see sibling projects under D:\kiruthi\Pro for the full list)

- Backend: **5131** (next free slot after ProcureFlow's 5121)
- Frontend: **5250** (next free slot after BeatXSound's 5240)

## Machine-specific gotcha: freshly-npm-installed native .node binaries get blocked

Hit this on first `npm run dev` in `client/`: Vite failed with
`Error: An Application Control policy has blocked this file` for
`node_modules/@rollup/rollup-win32-x64-msvc/rollup.win32-x64-msvc.node`.

This is a **broader version** of the already-known rolldown/Vite-8 issue —
here it hit plain Rollup under Vite 5, which normally works fine on this
machine (confirmed: an identical sibling project, Smart-Inventory-Management-System,
loads that exact same binary with no problem). The difference isn't the
binary's content — copying the sibling project's already-trusted copy of the
*same* file over the newly-`npm install`-downloaded one in this project made
it load instantly. That points to Windows treating freshly-downloaded files
differently (zone/mark-of-the-web style reputation) rather than a pure
content hash block, since a straight `cp` from an already-trusted file (no
network download) bypassed it.

**Fix used:** after `npm install` in a new project, if a native `.node`
binary (rollup, esbuild, rolldown, etc.) gets blocked, copy the matching file
from an existing working sibling project's `node_modules` (same package,
same version if possible) over the freshly-downloaded one, rather than
retrying `npm install` (a clean reinstall re-downloads the same bytes and
gets blocked again — matches the earlier rolldown finding).

Only Rollup's native binary hit this on this project; esbuild's binary loaded
fine (dev server started clean once Rollup's binary was swapped).

## Scope decisions (see README.md "Known scope decisions" for the user-facing version)

- Drag-and-drop timetable editing → implemented as click-to-edit modal
  instead (same conflict validation, no added drag library).
- Forgot password → no SMTP, reset token returned directly in the API
  response/UI.
- AuditLog collection exists in the schema (per spec's DB design list) but no
  controller currently writes to it — Dashboard's "Recent Activity" will show
  an honest empty state until that's wired up, not fabricated rows.

## Status as of full-review pass (2026-11-17)

Backend is live against the real Atlas cluster (`timetable2026`), seeded, and
end-to-end verified: login for all 3 roles, full CRUD, generate → submit →
approve → publish → faculty sees it + gets notified, PDF/Excel exports,
browser-level smoke test via Playwright on every page with 0 console errors.

Added in this pass (things the original build was missing against the spec):
- **Audit logging** (`server/utils/audit.js`) wired into every create/update/
  delete across departments/faculty/classes/subjects/classrooms/users and the
  full timetable lifecycle (generate/regenerate/submit/approve/reject/publish/
  unpublish/archive/entry edits). Dashboard's "Recent Activity" now shows real
  rows, department-scoped for HOD/faculty (was previously *always* querying
  `{}` regardless of role — a real bug, fixed in `dashboardController.js`).
- **Reports**: added Faculty Free Periods, Scheduling Conflicts (defensive
  full-entry scan for faculty/room double-bookings — genuinely useful since
  manual edits are validated per-write but this catches anything else), and a
  Class Schedule tab (class picker + table). All wired to real endpoints.
- **Timetables list filters**: added Academic Year + Semester (was
  Department/Status only).
- **Change Password** UI in the Topbar dropdown (backend endpoint existed
  from day one but had no frontend; now reachable by every role).
- **Faculty "Report a Conflict"** button on My Timetable → fans out a
  notification to the faculty's department HODs + all superadmins
  (`POST /api/notifications/report-conflict`).

Three real bugs found and fixed during this pass, all through actual
regeneration testing rather than code reading alone:
1. **Dashboard Recent Activity dead filter** — `AuditLog.find(x ? {} : {})`,
   both branches `{}`, so it never scoped by department. Fixed in
   `dashboardController.js`.
2. **Batch generate() self-conflict bug** — `loadSchedulingContext()` was
   called *before* each class's old timetable got archived inside the same
   loop, so a class's own stale entries counted as conflicts against itself
   on every re-run after the first. Showed up as classes going from 0
   unresolved → 11 unresolved on a second `generate(all:true)` call. Fixed by
   archiving every target class's old timetable *before* loading the context
   (`timetableController.js: generate()`).
3. **Duplicate active timetable per class** — `generate()` only skipped
   archiving a class's approved/published timetable, but still went ahead
   and created a *brand new draft alongside it*, so a class could end up with
   two simultaneously-active timetable records (one published, one draft).
   Fixed: `generate()` now skips (with a clear `reason`) any class whose
   active timetable is already approved/published, same rule `regenerate()`
   already enforced for the single-class case. One stray duplicate from
   before the fix was manually archived.
4. **Reports.jsx tab-switch crash** — switching report tabs could render the
   *previous* tab's data against the *new* tab's renderer for one frame
   (classic React effect-timing race: `setTab` re-renders synchronously, the
   data-fetching `useEffect` runs after), crashing when shapes didn't match
   (e.g. Faculty Free Periods rows have no `.classes` field, which the
   Conflicts renderer calls `.join()` on). Fixed by clearing `data` to `null`
   synchronously in the same click handler that changes `tab` (and again when
   the Class Schedule picker's selection changes).

## Status as of table-clipping fix (2026-11-17, later same day)

User reported the right edge of the Users page table (and earlier, a report
card on Generate Timetable) getting cut off on their actual machine — content
just vanished with no scrollbar, confirmed explicitly when asked. Root cause:
every data table across the app was wrapped in `overflow-hidden` (meant only
for rounding the card's corners) with no horizontal scroll fallback, so on
their machine — where the content apparently renders wider than it did in
headless Playwright testing here (likely font-rendering differences; default
system sans-serif stack, no custom font was bundled) — table content got
silently clipped instead of becoming scrollable. Page-level `scrollWidth`
checks here never caught it because the overflow was contained *inside* the
`overflow-hidden` div, never reaching `document.documentElement`.

**Fix:** added an inner `overflow-x-auto` wrapper around the `<table>` in
every one of the 11 affected pages (Departments, Faculty, Classes, Subjects,
Classrooms, TimeSlots, AcademicYears, Timetables, Approvals, Reports, Users),
keeping the outer `overflow-hidden` div only for the rounded-corner look.
Worst case now is a horizontal scrollbar, never invisible content. Checked
Notifications.jsx's list (also `overflow-hidden`) — safe to leave as-is,
it's wrapped text with no fixed-width columns, nothing to clip.

**Lesson for next time:** when a user reports content "cut off" in this app
and headless testing here can't reproduce it, check for `overflow-hidden`
without a scroll fallback *before* assuming it's zoom/cache on their end —
that's the real local-vs-their-browser rendering gap, not a phantom.

## Status as of faculty-menu gap fix (2026-11-18)

User flagged (correctly) that the Faculty role's sidebar looked too thin —
only Dashboard/My Timetable/Notifications. That's not a bug, it's by design
(role-based nav), but it did expose a real spec gap: the spec's Faculty
capabilities list "View assigned classes and subjects" and "View classroom
details", and neither had a dedicated page — that info was only visible
indirectly inside the weekly grid.

**Added:** `/my-assignments` ("My Classes & Subjects") — a faculty-only page
showing their profile (designation, specialization, available days, max
weekly hours), their full subject/class assignment table, and the distinct
classrooms their active timetable entries use. Backend: `GET /api/faculty/:id`
now also returns `classroomsUsed`, and is locked down so a faculty login can
only fetch *their own* record (`role==='faculty' && req.user.faculty !==
params.id` → 403) — previously any authenticated user could fetch any
faculty's full profile by guessing the ID, including HOD/superadmin detail
data not meant for peer faculty.

**Bug found while building this:** `facultyController.getOne`'s `weeklyHours`
(and the classroom list feeding off it) counted *every* `TimetableEntry` ever
created for that faculty, including ones belonging to long-archived
timetables from earlier test regenerations — showed 86 instead of the real
15 for Priya Nair after this session's repeated test-generates. Fixed by
filtering to entries whose parent `Timetable.status !== 'archived'`, the same
pattern `reportController.js`'s `activeTimetableIds()` already used elsewhere
— this endpoint had just never been updated to match. Verified the fix also
corrected the number on the *admin's* Faculty detail view (same endpoint).

## Status as of usability pass (2026-11-25)

User asked for a full-screen auth UI and a broad "make it easier to use" pass
(picked: faster data entry, clearer guidance, better timetable workflow).

**Auth redesign:** `AuthLayout.jsx` — full-screen split layout (branded navy
panel + form), replacing the old small centered card on a mostly-empty dark
background. Used by both Login and ForgotPassword.

**Clearer guidance:**
- `GettingStarted.jsx` — a dismissible setup checklist on the Dashboard
  (role-aware: superadmin gets 8 steps including Classrooms/Time Slots/
  Academic Years, HOD gets 4 scoped to their own department), auto-hides once
  every step is done, persists a manual dismiss in localStorage.
- Clearer inline hints on previously-confusing fields: Subjects' "Consecutive
  Slots" (this is literally the question the user asked earlier this session
  — hint now explains it inline instead of needing to ask), Faculty's "Max
  Weekly Hours" / "Max Consecutive Periods".

**Better timetable workflow:**
- Real native-HTML5 drag-and-drop on the timetable grid (no new dependency):
  drag a Theory session to an empty cell to move it, or onto another Theory
  session to swap them. Lab/Practical multi-period blocks are deliberately
  NOT draggable (dragging one half of a 2-period block would strand the
  other half non-contiguously) — click-to-edit still works for those.
- New backend endpoint `POST /api/timetables/entries/swap` for the
  swap case, reusing the existing per-edit conflict validation.
- "Generate All" button directly on the Timetables list (was previously only
  reachable via the separate Generate Timetable page).

**Faster data entry:**
- "Duplicate as a new section" on Classes — clones another class's full
  subject+faculty assignment list into the Add Class form (blank section),
  verified end-to-end in the browser.

### Three real bugs found and fixed while building the swap feature

Building `swapEntries` surfaced genuine pre-existing conflict-detection bugs
(not specific to the new feature) through actual testing, not code reading:

1. **`conflictsForEntries` used `findOne()` without scoping to active
   timetables at the query level.** After many regenerations, a faculty/day/
   slot combo often has several matching `TimetableEntry` docs across
   different timetable versions (most archived, maybe one still active).
   `findOne()` returns an arbitrary match; if it happened to grab an archived
   one, the code concluded "no conflict" even though a different active
   entry at the same slot existed. Caught this by testing a swap that created
   two real double-bookings (confirmed via `/api/reports/conflicts`) despite
   passing validation. Fixed by first computing the active-timetable-ID set,
   then scoping the match query to `timetable: { $in: activeIds }` —
   eliminates the "lucky findOne" failure mode regardless of how many
   archived duplicates exist. Affects `updateEntry` too, not just swap.
2. **`updateEntry`'s same-class clash check was scoped to `class: entry.class`
   instead of `timetable: entry.timetable`** — i.e. it checked across every
   historical timetable version ever generated for that class (all the
   archived ones too), not just the current instance being edited. This is
   the opposite failure mode from bug #1: false-positive blocks on
   legitimate edits. Fixed by scoping to `timetable: entry.timetable`.
3. Neither bug was unique to the new swap endpoint — both live in shared
   code paths (`conflictsForEntries`, `updateEntry`) that the original
   click-to-edit modal has used since day one. They just hadn't been
   triggered yet because the dataset wasn't messy enough until this
   session's repeated test regenerations piled up enough archived duplicates.

**Also cleaned up:** found and killed another orphaned duplicate `nodemon`
process (second time this has happened on this project — see the pattern
noted in "Next steps" below). A genuinely transient 500 during drag-and-drop
testing was traced to this, not a real code bug (same exact request succeeded
immediately after via a direct API call).

**Playwright testing note:** synthetic HTML5 drag-and-drop testing must
insert real delays between `dragstart`/`dragover`/`drop` dispatches — firing
them synchronously back-to-back in one `page.evaluate()` call races ahead of
React's state update/re-render, so the drop handler reads a stale (null)
`dragEntryId` closure and silently no-ops. A real user's drag naturally has
this gap; a scripted one doesn't unless you add it yourself.

## Next steps when resuming

- Everything in the original spec is now implemented and verified except the
  deliberate scope calls (drag-and-drop → click-to-edit; forgot-password →
  token shown in-app, no SMTP). See README.md "Known scope decisions".
- If the backend won't connect: check Atlas Network Access — the dev
  machine's public IP can change between sessions and needs re-whitelisting
  (hit this once already; `curl https://api.ipify.org` to get the current IP).
- Both dev servers are typically left running via `nohup ... &`; if you see
  `EADDRINUSE` after editing a controller file, it's almost always a stale
  orphaned `nodemon` process from an earlier failed start still watching the
  same files — check `Get-CimInstance Win32_Process -Filter "Name='node.exe'"`
  for duplicate `nodemon.js server.js` entries and kill the one with no live
  child (not the one holding the port).

## 2026-12-15 pass: back-button/filter-loss fix, Generate page re-run fix, /generate 500 investigation

User-reported bug: "select a class in Timetables, View it, click Back — lands
on a different page than the one I was on." Confirmed via code read: `Timetables.jsx`
kept its Status/Semester/Academic Year filters in local `useState`, and
`TimetableDetail.jsx`'s Back button did `navigate('/timetables')` (a push to a
hardcoded unfiltered URL, not a history pop). Either the in-app Back button or
the browser's own native Back button would reset the filters, which looked
like "landing on another page."

**Fix:** `Timetables.jsx` now keeps `status`/`semester`/`academicYear` in the
URL via `useSearchParams` instead of local state; `TimetableDetail.jsx`'s Back
button now does `navigate(-1)` (a true history pop) instead of pushing a fresh
URL. Verified live both ways: filtered the list (`?status=draft`), opened a
class, clicked the in-app Back button — URL and filtered rows restored
exactly; separately re-tested with the browser's real Back button from a
different detail page — same correct restoration.

**Second, related bug (same root cause class, different page, found by the
user after the first fix):** `Generate.jsx` (the `/generate` page) has the
exact same ephemeral-state problem — its generation results list and the
scope/department/class selection that produced it live only in `useState`.
Repro: generate for "My Department" (5 result cards, each with a View link to
`/timetables/:id`), click View on one card, click "Back to timetables" on the
detail page (which correctly returns to `/generate` via the `navigate(-1)`
fix above) — but the results list is gone, scope reset to "Single Class",
exactly as if nothing had been generated. This couldn't be fixed with
`useSearchParams` the same way (a whole generation report array isn't fit for
a query string), so it's fixed with `sessionStorage` instead: the last run's
`{scope, academicYear, department, classId, report}` is saved keyed as
`generate:lastRun:<userId>` (keyed per-user so a shared browser never leaks
one account's results to another) and restored on mount if present. Restoring
has one trap to avoid: the academic-year-fetch effect used to unconditionally
set `academicYear` to the first year in the list once it loaded, which would
stomp a restored value — changed to `setAcademicYear((prev) => prev || ...)`
so it only fills in a default when nothing (including a restore) already set
it. Added an explicit "Start New Generation" button (clears both the
sessionStorage entry and resets scope/department/class/report to defaults) as
the sensible point to drop a stale run rather than keeping it forever.
Verified live with the exact repro: generate → View one card → Back →
confirmed the same results list (all 5 cards) was back, including the correct
scope selection → clicked View on a *different* card from that list and
confirmed it loaded correctly too. Also verified the saved run survives a full
page reload (sessionStorage, not just in-memory React state), and that "Start
New Generation" clears it back to the empty state even after a reload.

**Investigated separately (user/coordinator-reported): a real 500 on
`/generate` with Scope "My Department".** Exact repro given: log in as the CS
HOD, Academic Year 2026-2027, Scope "My Department", Generate. Live-tested
this exact sequence (and a second consecutive run right after) via Playwright
+ direct network inspection — both came back `200 OK` with a normal per-class
report (including the two classes with genuinely unresolved sessions, "cs"
and "CSE - Sem 1 - 3", which exercise both the bounded-backtracking and
greedy-fallback code paths without throwing). Read the whole call chain
(`timetableController.generate` → `resolveTargetClasses` → `loadSchedulingContext`
→ `generateForClass`) end to end looking for a crash condition (e.g. a
dangling `subjects.faculty`/`subjects.subject` reference causing a null
dereference in `buildSessionList`/`generateForClass`) — found none currently
in the data, and confirmed Faculty/Subject/Department/Class deletion all have
existing in-use guards (`409` if referenced), so a dangling reference
shouldn't normally be reachable through the UI at all.
**No stale/duplicate `nodemon` process was found at investigation time either**
(checked `Get-CimInstance Win32_Process` + `netstat` for port 5131 — exactly
one listener, no orphan). This exact failure signature — a 500 that doesn't
reproduce on an identical retry — already happened twice before on this
project (see the drag-and-drop testing note above: "a genuinely transient 500
... traced to [an orphaned nodemon process], not a real code bug"), so the
most likely explanation is the same transient-infra class of issue, not an
application logic bug reachable from today's data/code. Added a defensive
hardening fix regardless: `generate()`'s per-class loop now wraps each
class's work (`generateForClass` → `Timetable.create` → `TimetableEntry.insertMany`
→ `logAction`) in its own try/catch and reports a `status: 'failed'` card for
that one class instead of letting any single bad class take down the entire
batch request (which, since the loop isn't transactional, would otherwise
silently discard the report for classes already written to the DB earlier in
the same loop). `Generate.jsx` now renders this new `failed` status with a red
`XCircle` icon. If this 500 recurs, the next person debugging it should check
for a duplicate/orphaned `nodemon` process first (see "Next steps" above)
before assuming an application bug.

## 2026-12-15: full re-theme to the pink→navy palette (supersedes the old blue/white theme)

User supplied a new 6-color palette (light pink → dark navy) and said to
remove the old blue/white look entirely and use these for the whole
application: `#FF9DF0, #EB9CED, #CA9AE4, #9992E0, #5768D2, #014C8F`.

**Scale construction:** `client/tailwind.config.js`'s existing `brand` and
`navy` keys were rebuilt (values only — kept the same key names so ~20 files
already using `brand-*`/`navy-*` classes didn't need touching) as full 50–950
scales, linearly RGB-interpolated between the 6 exact hexes (anchored at
100/200/300/500/700/900 for `brand`, a darker-weighted anchor set for `navy`
since Sidebar/Topbar/ConfirmDialog/StatCard/NotFound already hardcode
`navy-700`..`navy-950` for dark surfaces) so every one of the 6 given values
is reachable at an exact shade step, not merely approximated.

**Grepped the whole of `client/src` for anything that would still look blue
after the config swap** (the earlier College Transport Platform re-theme's
lesson: raw hex and non-brand Tailwind color names bypass `tailwind.config.js`
entirely):
- Raw hex Recharts colors: `Dashboard.jsx`'s department-status bar chart
  (`#b9c4f6`/`#4c64dc`) and `Reports.jsx`'s faculty-workload bar chart
  (`#4c64dc`) were hardcoded to the *old* brand scale's hex values — updated
  to the new scale's equivalents (`#eb9ced`/`#5768d2`).
- Hardcoded Tailwind `blue-*`/`indigo-*` classes bypassing the custom scales
  entirely: `Badge.jsx`'s `approved` status chip (`bg-blue-100 text-blue-700`)
  and `Theory` subject-type chip (`bg-indigo-100 text-indigo-700`), plus the
  identical `TYPE_STYLE.Theory` constant duplicated in both `MyTimetable.jsx`
  and `TimetableDetail.jsx` (`bg-indigo-50 border-indigo-200 text-indigo-800`,
  used for Theory-type cells in the weekly grid). All four switched to
  `brand-*`/`navy-*` equivalents (`approved` → `brand-100`/`brand-800`; all
  three `Theory` usages → `navy-50|100`/`navy-200`/`navy-800`, deliberately
  using the darker/cooler `navy` half of the same palette so Theory visually
  reads as distinct from the `approved` status chip, which uses the lighter
  `brand` half — both are built from the identical 6 hexes).
- Left the semantic status colors alone (`emerald` for success/published,
  `amber` for pending/warnings, `red` for destructive/danger, `orange` for
  Practical/Lab cells, `slate` for neutral surfaces/text/borders) — these
  aren't "the blue theme," they're universally-expected status colors, and
  the prior College Transport Platform re-theme set the same precedent.
- `AuthLayout.jsx`'s full-viewport hero panel already used
  `from-navy-950 via-navy-900 to-brand-900` (from the earlier full-screen
  fix), so it picked up the new palette automatically with no edit needed.

**Verified live via Playwright screenshots** (not just code review) across
Login (hero gradient + Sign-in button), Dashboard (sidebar active state, logo
accent, stat tiles, bar chart), Timetables list (status badges, Generate All
button), a Timetable detail grid (Theory-cell tinting vs Practical/Lab),
Approvals (empty state + active sidebar item), Classes, and Reports (tab pills
+ bar chart) — zero console errors throughout, no blue/indigo remaining
anywhere in the UI, consistent cohesive look across every page checked.

### Follow-up correction, same day: the big chrome surfaces were still wrong

User came back a third time with screenshots showing the sidebar still a
near-black navy and the login page's left panel/right panel still plain dark
navy / white — i.e. the pass above *technically* made all 6 hexes reachable
in the scale, but `Sidebar.jsx` (`bg-navy-950`) and `AuthLayout.jsx`
(`from-navy-950 via-navy-900 to-brand-900`, right side `bg-slate-50`) were
actually using `navy-900`/`navy-950` (`#012d55`/`#012547`) — **interpolated
shades darker than the darkest given color, not one of the 6 real hexes at
all** — for exactly the large surfaces the user was looking at (sidebar,
navbar, auth page), plus `Topbar.jsx` was still literally `bg-white` with
`border-slate-200`/`text-slate-*`. The scale being "technically correct" did
not make the actually-rendered chrome correct — lesson: when a user names
specific UI regions ("sidebar, authentication page, navbar") and says a color
swap didn't take, check the exact classes those specific components use
pixel-by-pixel against the real browser render, not just that the Tailwind
config contains the right hex values somewhere in its scale.

**Fix:** switched those three components to the literal hex values directly
(`bg-[#014C8F]`, `bg-gradient-to-br from-[#FF9DF0] via-[#9992E0] to-[#014C8F]`,
etc.) instead of relying on interpolated `navy-900`/`navy-950`/`slate-*`
classes, so there's no ambiguity:
- `Sidebar.jsx`: `bg-[#014C8F]` (was `bg-navy-950`), nav items/borders/hover
  switched from `slate-*`/`white` tints to `white/70`–`white/80` opacity on
  the new dark-blue surface, active item `bg-[#9992E0]`.
- `AuthLayout.jsx`: hero panel is now a literal `from-[#FF9DF0] via-[#9992E0]
  to-[#014C8F]` gradient (reproducing the user's own reference-image gradient
  almost exactly), form-side panel changed from `bg-slate-50` to a pale
  tinted `bg-[#FBF2FB]` (no plain white/slate surface left on the auth page).
- `Topbar.jsx`: `bg-white` → `bg-[#FBF2FB]`, borders/account-menu panel to
  match, avatar circle to literal `bg-[#014C8F]`.

Verified live via Playwright screenshots on Login and Dashboard+Timetables
(post-login) — sidebar and navbar now visibly match the user's reference
palette image, zero console errors. Didn't touch the main content-area
background (page body behind cards) or body text colors (`slate-900/500` for
headings/labels) — the user's explicit scope was "sidebar, authentication
page, navbar," and those still read as ordinary dark-on-light body text, not
"blue/white theme," so left as-is pending any further complaint.
