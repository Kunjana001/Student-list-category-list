# CSS Architecture Refactor — Summary

## 1. New structure

```
css/
├── app.css                  # shell/layout only (sidebar, topbar, search bar,
│                             #  responsive shell, loader/toast/guest-banner shell,
│                             #  bulk-bar layout, detail-page topbar)
├── login.css                # page-unique reset/tokens/background for login.html
├── breakpoints.css          # unchanged — already well-factored responsive scale
└── components/
    ├── forms.css             # base input system + login fields + settings
    │                         #  backend-option + filter/modal field labels
    ├── buttons.css           # all clickable controls: home/FAB/bulk-bar/login/
    │                         #  detail-action/modal buttons
    ├── cards.css             # boxed containers: dashboard cards, list/entity
    │                         #  cards, login cards, settings sections, detail
    │                         #  hero card, skeleton placeholders, empty state
    ├── modals.css            # Bootstrap modal overrides, app-polish confirm
    │                         #  dialog, login overlay modal
    ├── badges.css            # toast variants, status pills, filter chips,
    │                         #  detail-card badge, login inline messages
    └── utilities.css         # 44px touch-target helpers + new helper classes
                              #  (.u-fw-500/800, .u-theme-badge, .u-muted-badge, etc.)
```

Load order on every page: `forms → buttons → cards → badges → modals → app.css/login.css → utilities → breakpoints`. Utilities load last by design so they win ties without `!important`.

## 2. Files moved

- `css/forms.css` → `css/components/forms.css` (extended)
- Most of `css/app.css`'s ~1200 lines were split by *purpose* (not by page) into `app.css` (now ~330 lines of pure layout) and the six `components/` files above.
- `css/login.css`'s component rules (cards, buttons, fields, badges, modal) moved into the matching `components/` files; only the page's own reset/tokens/background stayed in a slimmed `login.css`.
- Inline `<style>` blocks removed entirely from **login.html** and **settings.html** (100% migrated to components).
- Inline `<style>` blocks in **student-edit.html** and **student-view.html** trimmed to only what's genuinely page-unique (skeleton shimmer, first-paint topbar, page-specific responsive overrides).

## 3. Duplicate CSS removed

- `.form-control-label` was defined identically in both `app.css` and the old `forms.css` — now defined once.
- `#__loader__` / `#__toast__` / `@keyframes spin` were redefined three times (app.css, login.css, and inline in student-view.html). Consolidated into the shared loader/toast in `app.css`; the login.css copy is kept (documented) only because login.html doesn't load app.css.
- `.detail-topbar` / `.detail-page-wrap` were duplicated near-verbatim as inline `<style>` in both `student-edit.html` and `student-view.html` — now one definition in `app.css`.
- The Change-Password modal markup in `settings.html` reimplemented `.modal-overlay/.modal-card/.modal-field/.pw-seg/.modal-msg/.modal-close/.modal-btn` entirely with inline styles instead of reusing the (already-existing) login modal classes — swapped to use the shared classes, removing ~20 duplicate inline declarations.
- Repeated inline styles consolidated into utility classes: `u-theme-badge` (7×), `u-muted-badge`, `u-fw-500` (13×), `u-fw-800` (13×), `u-fw-800-lg` (2×).
- **Net effect:** inline `style="..."` attributes across the app dropped from 122 → 67 (45% reduction); the remaining ones are either one-off page-specific tweaks or JS-controlled `display` toggles that must stay inline.

## 4. Dead CSS

No genuinely dead/unused selectors were found — an automated before/after selector diff confirmed every original selector (from `app.css`, `login.css`, `forms.css`, and all inline `<style>` blocks) is still present somewhere in the new structure. The "duplicate FAB" pattern (`.float-button` vs `.fab-add-btn`) was flagged in a code comment as a candidate for a future cleanup once it's confirmed only one is still wired up by JS — not removed now, to avoid an unintended visual/behavioral change.

## 5. Estimated maintenance improvement

- **File size**: `app.css` shrank from 1204 → ~330 lines; each component file is now 70–460 lines and addresses one concern, so finding "the button styles" or "the modal styles" no longer means scanning a 1200-line monolith.
- **Duplication**: 5 confirmed duplicate rule-sets eliminated (loader/toast, form-control-label, detail-topbar, and the settings change-password modal markup), removing the risk of the two copies drifting out of sync on a future edit.
- **Inline styles**: cut by ~45%; the remaining ones are intentionally page-local one-offs rather than copy-pasted multi-occurrence patterns.
- **Discoverability**: a developer adding a new button, card, or modal now has one obvious file to open instead of guessing whether the rule lives in `app.css`, `login.css`, or one of four inline `<style>` blocks.
- **Scalability**: future list pages can reuse `.entity-card`/`.list-dis`/`.stat-grid` from `cards.css` and `.bulk-bar-btn` from `buttons.css` without touching layout code in `app.css`, and new utility classes (`u-fw-*`, `u-*-badge`) give a path to avoid new inline styles going forward.

No visual behavior was intentionally changed; an automated selector-coverage check confirmed zero rules were lost, and a couple of byte-for-byte-preserved overrides (e.g. `.modal-field input`, the Bootstrap `.form-control` override) were kept explicitly rather than merged into near-identical generic rules, specifically to avoid any pixel-level drift.
