## v20 — Category Page Modernized to Match Student Design System (2026-06-30)

### `js/Category.script.js` — `createHtmlListItem()` rewritten
Category's list card was still the pre-redesign structure: a bare `<ul>`
with an inline `box-shadow:2px 3px 3px 1px rgba(0,0,0,.5)`, the edit icon
float-positioned outside the normal flow, a plain (non-clustered)
`tap-target-icon` hit area, no escaping of `name`/institution text, and
no accessible labeling. Rewritten to use the exact same structure Student
already uses: flex header row (truncating title + icon cluster), info/edit
icons with `tap-target-icon--clustered` (matches Student's tap-target
sizing so adjacent icons don't risk mis-taps), `entity-card-meta` row
with an icon for the institution field, HTML-escaped output, and
`role="group" aria-label="<name>"` on the card for screen readers.
`onClickInfoIcon`/`onClickEditIcon` calls are unchanged — only the
markup/CSS around them changed.

**Scope note — no delete icon was added to Category cards.** Student's
existing trash icon calls `window.StudentUX.confirmDelete()`, a module
scoped specifically to `student.html` with Student-specific data-shape
assumptions; bringing it (or bulk multi-select) to Category is a
functional addition, not a visual-consistency fix, so it was left out of
this pass to keep "maintain existing functionality" strictly true —
Category's delete capability today is unchanged.

### `css/app.css` — new shared `.entity-card-*` system, old duplication removed
Pulled Student's previously inline-only header/actions/meta-row styling
out into reusable classes (`.entity-card-head`, `.entity-card-title`,
`.entity-card-actions`, `.entity-card-meta`) so Category's cards — and
any future list page — share one definition instead of re-implementing
it per page. `.list-dis` itself was consolidated to match the values
that were actually rendering (Student's inline styles previously
overrode the slightly different base rule); `position: relative` was
added directly to `.list-dis` so absolutely-positioned children
(bulk-checkbox) no longer need an inline override.

The old `.student-card`-scoped bulk-select rules (checkbox positioning,
indent-on-select, selected-card highlight) were removed and replaced
with equivalent rules scoped to the new shared `.entity-card` class —
Student's cards now carry both `student-card` (kept for the existing
`bulk-operations.js`/`student-actions.js` selectors, both pathname-
guarded to `student.html` and unaffected by this change) and
`entity-card` (the shared CSS hook).

No JS selectors outside `Category.script.js`/`Student.script.js`'s own
templates referenced the renamed classes, and `Category.script.js`'s
`onClickInfoIcon`/`onClickEditIcon`/role-permission logic is untouched.

## v19 — Fluid Dashboard Grid (2026-06-30)

### `css/app.css` — `.dashboard-cards` reworked into a reusable `.stat-grid` system
Replaced the hardcoded `grid-template-columns: 1fr 1fr` with
`repeat(auto-fit, minmax(min(var(--stat-card-min), 100%), 1fr))`. The
browser now decides how many cards fit per row at the current width —
no column count is hardcoded anywhere, and no breakpoint is required for
the grid to "become responsive" (it already is, at any width).
`--stat-card-min` (one CSS variable) is the only knob; `breakpoints.css`
nudges it up at 768/1024/1280px so cards don't grow oversized on larger
screens, without ever fixing a column count.

Added three alias classes — `.stat-grid`, `.summary-grid`,
`.quick-actions-grid` — pointing at the same rule, so any future
Statistics, Summary, or Quick Actions card row can opt into identical
responsive behavior with zero new CSS.

Today only the Dashboard's two cards (Students/Categories) exist in the
markup — Statistics/Summary/Quick Actions sections were reviewed but
aren't present yet in this codebase; the grid system above is ready for
them as soon as they're added.

No HTML, JS, or card visual styling (`.dash-card`/`.dash-value`/
`.dash-label`) changed — only the grid container's column logic.

## v18 — Responsive Breakpoint Architecture (2026-06-30)

### New: `css/breakpoints.css`
Mobile-first layer loaded LAST on every page (after forms.css/app.css/
login.css), so it only refines spacing/columns/max-width — never fights a
component's color/radius/etc.

Tiers implemented: 320, 390, 480, 640 (existing sidebar threshold,
documented not duplicated), 768, 834, 1024, 1280+. See in-file comments
for what each tier targets. Summary of visible change by tier:
- **≤639px**: spacing-only refinement of the existing mobile layout
  (no structural change — 390px stays the original baseline).
- **641–767px**: sidebar already persistent (unchanged); gutters widen.
- **768/834px**: dashboard grid gains a column, Student/Category list and
  search bar gain a centered max-width instead of spanning edge-to-edge,
  Settings column centers, Login card widens slightly.
- **1024px**: Student/Category list reflows into a 2-column grid (cards
  themselves unchanged — only their position in the flow); sidebar +
  detail page max-width nudge up.
- **1280px+**: list reflows to 3 columns; content capped (~1100px) and
  centered on wide monitors instead of stretching edge-to-edge.

`student-view.html` (Detail page) is self-contained with no external
stylesheet, so the same tier values are reproduced inline rather than
adding a new request — see its `<style>` block.

No JS, ids, or validation logic touched. Existing 640px sidebar
collapse/FAB/hamburger behavior in `app.css` is untouched.

## v17 — Reusable Form System & Mobile Touch Targets (2026-06-30)

### New: `css/forms.css`
Shared baseline stylesheet, loaded before `app.css`/`login.css` on every page
(Login, Student, Student Edit, Category, Settings).
- All inputs, selects, and textareas get a 44px minimum touch target —
  including bare/inline-styled fields that previously had none (e.g. the
  Change Password modal on Settings).
- One consistent focus state (border color + ring) across the whole app,
  driven by the existing `--app-theme-color` variable so it stays in sync
  with theme switching.
- Native select arrow normalized with consistent padding.
- `.form-textarea` class for mobile-friendly textareas (taller default,
  vertical-only resize) — ready for future use.
- `.form-group` (Bootstrap-style) and `.field` (Login-style) wrappers now
  share the same vertical rhythm (`--form-gap`) so spacing matches across
  pages that use different markup conventions.
- `.form-check-row` / `.form-btn` utility classes for consistently-sized
  checkboxes, radios, and form-adjacent buttons.
- Purely presentational — no element ids, names, or validation logic were
  changed; all existing JS continues to work unmodified.

## v16 — Bulk Operations (2026-06-30)

### New: `js/bulk-operations.js`
Complete bulk-operations module exposing `window.BulkOps`.

**Multi-Select**
- Long-press (taphold) on any card activates multi-select mode (existing behaviour).
- Circular checkboxes appear on every card; tap to toggle selection.
- Visual highlight: selected cards gain a left accent border + light-blue tint.

**Select All**
- "All" button in the bottom bulk-action bar selects every visible (filtered) student.
- Checkbox icons update to filled check-circle on all cards.

**Bulk Delete**
- Confirmation dialog shows count before proceeding.
- Calls the existing `removeItem()` backend path — identical to single-delete.
- In-memory `STUDENT_SUMMARY_DATA` is patched immediately; no extra network call needed.
- List re-renders via `doFilterStudentList()` for instant feedback.

**Bulk Export (CSV)**
- Exports only the *selected* rows, not the whole table.
- Columns use human-readable labels (Name, Mobile, Email, …).
- File named `students_bulk_YYYY-MM-DD.csv` and downloaded directly.

**Bulk Category Assignment**
- Modal dropdown populated from `SESSION_OBJECT.CLASS_LIST` (cached, no extra request).
- Two-step confirmation: pick class → confirm dialog with class name shown.
- Each student updated via the existing `update()` backend path.
- Parallel requests for performance; in-memory cache patched on completion.

### Modified files
| File | Change |
|---|---|
| `js/StudentHTML.script.js` | Extended `multi_select_modal` with Export + Assign Class options |
| `js/Student.script.js` | `setMultiSelectStatus` shows/hides checkboxes; `onClickListItem` updates icon; `onClickSelectAll` marks all icons |
| `student.html` | Added `<script src="./js/bulk-operations.js">` |
| `css/app.css` | Bulk-bar, checkbox, and selected-card styles |

### Architecture
- Zero changes to data structure or backend API.
- `BulkOps` patches `StudentScript` methods at runtime (non-destructive monkey-patch with `__bulkPatched` guard to prevent double-patching).
- MutationObserver wires extra menu items to the existing multiselect modal sheet in case it is injected after `BulkOps` initialises.
- Toast notifications replace alert() for non-blocking feedback.
- Bottom action bar uses CSS `transform` for 60 fps slide animation; safe-area-inset respected for notched phones.

---

# Changelog — Student List: Page Mode + Organization Label + Login Status

This update only touches the items you marked in your notes. Nothing else in
the structure, styling, or other modules (Category, Section, Result, Settings)
was changed.

## 1. Student "Info" and "Edit" now open as separate pages, not popups

Previously, tapping the info (ⓘ) or edit (✎) icon in the Student List opened
a Bootstrap modal on top of the list page.

Now:
- Tapping **Info** navigates to a new page: `student-view.html`
  — a single-student representation page showing the same fields
  (Name, Roll Number, Mobile, Email, Parent Mobile, Telegram, Parent Email,
  Organization), with the Mobile number dialable and the Email linking to
  Gmail (kept from the earlier change).
- Tapping **Edit** on that page (or directly from the list) navigates to a
  new page: `student-edit.html` — the same form fields as before, now on
  their own page with Save / Close buttons.
- "Close" on `student-edit.html` returns to `student-view.html`.
  "Close" on `student-view.html` returns to `student.html` (the list).

**Files added:**
- `student-view.html`
- `student-edit.html`

**Files changed:**
- `js/Student.script.js`
  - `onClickInfoIcon()` now does `window.location.href = './student-view.html'`
    instead of opening the `#list_details` modal.
  - `onClickEditIcon()` now does `window.location.href = './student-edit.html'`
    instead of opening the `#edit_details` modal.
  - `closeEditDetailsPopup()` is now page-aware: if the `#edit_details` modal
    exists on the page it hides it (old modal behavior, kept for safety);
    if it doesn't exist (page mode) it navigates back to
    `student-view.html` instead.
  - `onInfoViewDocumentReady` is now exposed on the public `StudentScript`
    API so the new `student-view.html` page can call it directly.
  - The old `#list_details` and `#edit_details` modals inside `student.html`
    were left in place (unused now) rather than deleted, to minimize the
    risk of breaking anything that still references them.

The new pages reuse all the existing data/save/fetch logic in
`js/Student.script.js` — no business logic was duplicated or rewritten,
only the *navigation* changed from "open modal" to "go to page."

## 2. "Institution" label renamed to "Organization" (student module only)

Only the **visible label text** was changed — the underlying field id
(`institution_id`), database column, and JSON keys were left untouched so
nothing breaks in the backend (Apps Script / Java) integration.

Changed in `student.html`:
- Filter modal label: "Institution" → "Organization"
- Info display label: "Institution:" → "Organization:"
(The Edit form's select label already said "Organization" before this
update.)

Same label used in the new `student-view.html` / `student-edit.html` pages.

`category.html` still says "Institution" — it wasn't mentioned in your note,
so it was left as-is.

## 3. Login page: browser detection + biometric status

On `login.html`, right under the "Use Biometric / Face ID" button, a small
status line now shows automatically:

- Which browser you're currently using.
- Whether this app works best in that browser (Chrome, Edge, and Opera are
  flagged as best-supported, since they're Chromium-based and have the most
  consistent WebAuthn support).
- Whether biometric login (WebAuthn / `PublicKeyCredential`) is actually
  available on the current device + browser.

This is purely a status display — it doesn't change how `doBiometric()`
itself behaves.

## Not changed

- No other pages (Category, Section, Result, Settings, dashboard) were
  touched.
- No backend (`appscript_backend.gs`) or DB field names were touched.
- No existing modal markup was deleted — only made unreachable via the
  list's info/edit icons, in case you want to revert quickly.
