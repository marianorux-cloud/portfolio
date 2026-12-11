# JavaScript Quality Audit — v2

Scope: `js/*.js` (8 files, 2,185 LOC) plus the HTML/CSS those scripts depend on.
Process: DISCOVER → RESOLVE (smallest safe diff, `node --check` after every file)
→ VERIFY (all-file syntax check, served site, browser-driven interaction tests).

Result: **25 findings fixed** — 5 critical, 14 major, 6 minor. Three atomic commits,
nothing pushed. Out-of-scope defects are listed under [Deferred](#deferred).

Line numbers below are **pre-fix** anchors.

---

## Critical

| ID | Location | Problem | Risk | Fix |
|----|----------|---------|------|-----|
| C1 | `js/film.js:7` | Placeholder SVG used `fill="%23d0d0d0"` inside a string that `encodeURIComponent()` encodes again → `%2523d0d0d0` → invalid colour literal. | Every loading cell painted **black**. | Emit `fill="#d0d0d0"` and let `encodeURIComponent` encode the `#` once. |
| C2 | `js/film.js:50,96,110,111,125` | `photo.alt` dereferenced in five analytics calls without checking `photo`. | `TypeError` inside the handler; remaining tracking in that handler never runs. | `alt: photo ? photo.alt : ""`. |
| C3 | `js/umami-helpers.js:97` | `.privacy-modal__overlay` dereferenced unconditionally. | Missing overlay → `TypeError` aborts privacy-modal wiring (Escape, toggles). | Resolve `overlay` once, attach the listener only if present. |
| C4 | `js/lightbox.js:124` | `open()` accepted `config.items` without checking length. | `items[0]` reads throw `TypeError` on empty input. | Return early when `items.length === 0`; also guard `renderCurrentItem()`. |
| C5 | `js/lightbox.js:146,156` | Lightbox forced `body.style.overflow = "hidden"` then `""` on close. | Closing the lightbox **unlocked the project modal underneath** (and any other scroll lock), losing the page's own value. | Save the inline value on first open, restore it on close; never record `"hidden"` as the value to restore. |

Commit: `31f35c3`.

---

## Major

| ID | Location | Problem | Risk | Fix |
|----|----------|---------|------|-----|
| M1 | `js/scripts.js:338–427` | Skip-link, LinkedIn, logo and 404 handlers were bound at module eval. Navbar/footer are fetched fragments. | **All logo/skip analytics were dead**; every `Analytics.track` there was unreachable. | Moved into `initTracking()`, called from `init()` on `components:loaded`. |
| M2 | `js/scripts.js:387` | 404 branch tested `location.pathname === "/404"`. | GitHub Pages serves `404.html` at the requested URL, so the branch **never fired**. | Detect the 404 document by the `.page__link` element that exists only there; the two logo trackers there were duplicates of M1 and were merged. |
| M3 | `js/scripts.js:289,318` | Nav destinations derived by string-testing the raw href (`href.startsWith("./") ? … : "home"`). | Both navbars use page-relative hrefs (`./` is `/work/` on the work page, `/film/` on the film page) → **every subpage click logged `home`**; a null href threw. | Resolve with `new URL(href, location.href)` and classify the pathname (`pageFromPath`). |
| M4 | `js/components.js:70` | Active nav item picked from href substrings (`includes("work")`, `href === "./"`). | **`/work/` had no `aria-current`** (its link is `./`), and `/film/` marked *work* active because the shared secondary navbar hardcodes work-relative links. | Derive the page from the pathname and match the link's visible label (both navbars label items by page name). |
| M5 | `js/project-modal.js:459,550` | Scroll lock used `body.classList.add("modal-open")`. | `.modal-open` has **no rule** in `css/styles.css` → the page scrolled behind the dialog. | Lock with an inline `overflow` (same mechanism as the lightbox/privacy modal), cleared on close. |
| M6 | `js/project-modal.js:60–86` | Split-media normalization dropped `width`/`height`. | `--split-media-ratio` summed to **0** for every split section. | Preserve both fields. |
| M7 | `js/project-modal.js:686` | `preventDefault()` ran before checking `dataset.projectId`. | Any future `.btn.btn--primary` without a project id would have its click silently swallowed. | Return early unless `btn.dataset.projectId` exists, then `preventDefault()`. |
| M8 | `js/project-modal.js:659`, `js/scripts.js:438` | Document and modal scroll handlers read `scrollHeight`/`clientHeight` on every event. | Forced synchronous layout on each scroll frame; measurable jank on long pages. | Coalesce to one read per `requestAnimationFrame`. |
| M9 | `js/scripts.js:451,477` | Filter pill used `dataset.keyword` unchecked; sort used bare `parseInt(dataset.year)`. | A pill without a keyword **hid every card**; a card without `data-year` produced `NaN` and an unstable sort. | Return early on empty keyword; fall back to `0` for missing years. |
| M10 | `js/scripts.js:211` (open rAF) | `openMenu()` added `.mobile-menu--open` in an unguarded rAF. | Opening and closing within one frame left the menu visibly open after `hidden` was set. | `menuShouldBeOpen` flag checked inside the callback. |
| M11 | `js/lightbox.js:246,252` | Arrow keys mutated `currentIndex` directly instead of calling `navigate()`. | Keyboard paging bypassed the analytics the button path emits. | Call `navigate(±1)`. |
| M12 | `js/lightbox.js:54`, `js/project-modal.js:431` | Focus-restore fallback took the first match of `FOCUSABLE_SELECTOR`. | That match can be inside a closed dialog, where `focus()` is a no-op and focus is stranded on `body`. | Skip candidates inside `[hidden]` subtrees. |
| M13 | `js/scripts.js:485` | `openLightboxForElement()` called `window.Lightbox.open` unguarded. | On a page where `lightbox.js` is absent/late, clicking a card threw instead of no-op'ing. | Guard for `window.Lightbox` + `open`. |
| M14 | `js/theme-init.js:4` | Any `localStorage.theme` string was written to `data-theme`. | Values without a stylesheet branch silently lost all theme rules. | Accept only `light`/`neutral`/`dark`. |

Commits: `50b4883` (M1–M13), `e530390` (M14).

---

## Minor

| ID | Location | Problem | Fix |
|----|----------|---------|-----|
| m1 | `js/project-modal.js:197` | Arrow SVG path literal duplicated instead of using `ARROW_RIGHT_PATH` (line 19). | Reuse the constant. |
| m2 | `js/project-modal.js:791` | `aria-label="Project details"` always shadowed by `aria-labelledby`. | Drop the redundant label. |
| m3 | `js/project-modal.js:9,564,656` | `closingViaHistory` was written but never read. | Remove. |
| m4 | `js/components.js:63–65` | `.catch()` on `Promise.all(injections)` was unreachable — `injectComponent()` already absorbs per-component failures. | Remove the dead branch. |
| m5 | `js/scripts.js:359` | `.experience__view-work` tracker bound to a selector with **no matching element** (7 orphaned CSS rules). | Remove the dead handler. |
| m6 | `js/theme-init.js` | Inconsistent indentation in the View Transitions block. | Normalised (incidental to M14). |

---

## Verification

Syntax: `for f in js/*.js; do node --check "$f"; done` → clean. `grep -rn "console.log" js/` → none.

Served with `npx serve .` and driven in a real browser:

| Area | Result |
|------|--------|
| Console on `/`, `/work/`, `/film/` | 0 errors, 0 warnings |
| Theme toggle | `dark → light → neutral → dark`, `aria-label` and `localStorage.theme` update |
| Mobile menu | open sets `aria-expanded`, `inert` on main+footer, `overflow:hidden`; focus on close button; Tab wraps; Escape closes and returns focus to the toggle; same-frame open+close leaves no stale class |
| Project modal | opens via button and via `#deep-link` on fresh load; body locked; focus on close button; Tab trap wraps both directions; next-nav updates title, hash and focus; Escape restores focus to the originating card, clears hash and lock |
| Lightbox inside project modal | opens at `1/3`; ArrowRight → `2/3` with tracking; Escape closes **only** the lightbox and the modal stays open with the body still locked (C5) |
| Film page | 9 lazy cells decode placeholder to `fill="#d0d0d0"`; lightbox open → arrow → Escape; focus returns to the originating cell |
| Privacy modal | opens, trap wraps, Escape closes, lock cleared, focus back on footer trigger |
| 404 | served at `/does-not-exist`: visit event fires on init; home link + both logos tracked |

---

## Deferred

Not fixed because they live outside `js/`, per the agreed scope boundary. Each was
verified as a real defect.

1. **`assets/components/navbar-secondary.html` uses work-relative hrefs** (`./` for
   work). On `/film/` the *work* link therefore navigates to `/film/`. The JS now
   identifies the active item by label so the highlight is right, but the link
   target is still wrong. Fix: absolute `/`, `/work/`, `/film/`.
2. **`css/styles.css` (HEAD) has no rules for** `.modal-open`, `--split-media-ratio`,
   `.project-modal__grid*`, `.project-modal__split*`, `.project-modal__video-poster`.
   Modal grid/split/video sections render unstyled. The scroll lock no longer depends
   on `.modal-open` (M5) and the split ratio is now computed (M6), but the CSS is
   still missing.
3. **`404.html` has no machine-readable page marker.** Detection now relies on
   `.page__link`; a `data-page="404"` attribute would be more explicit.
4. **`.experience__view-work` CSS is orphaned** (7 rules, no element in any page).
   Either restore the element or delete the rules.
5. **Uncommitted `css/styles.css` changes** were already in the worktree and were
   being edited by another process during this session. Untouched — not part of
   this audit.

Repo state: branch `v2`, commits `31f35c3`, `50b4883`, `e530390`. No push.
