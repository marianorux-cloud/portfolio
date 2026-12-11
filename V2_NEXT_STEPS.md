# V2 Next Steps (caveman plan)

> Source plans: `V2_PLAN.md`, `V2_UPDATED_PLAN.md`, `COMPONENTS_PLAN.md`.
> This doc = decisions + open stuff + execution plan. No fluff.

## Decisions (locked)

| # | Decision | Pick | Why (caveman) |
|---|---|---|---|
| 1 | Mobile menu structure / name | **C: reuse nav + list, BEM-consistent** | Menu = part of navbar, not own beast. Reuse `.navbar__list` / `.navbar__item`. New element = `.navbar__menu` (dialog overlay, belongs to navbar block). Nav inside menu = `.navbar__nav .navbar__nav--mobile` (modifier = mobile state). Open state = `navbar__menu[open]` (native dialog) or class hook only if needed. No `.mobile-menu` top-level block. One list, one truth. |
| 2 | Focus / semantics | **A: native `<dialog>` + `showModal()`** | Browser give trap, Esc, inert bg, focus return. Less hand-roll JS. Full-screen = CSS. Menu still nav; dialog = container. Good a11y. |
| 3 | Overlay size | **Full screen** | Confirmed. Keep current feel. |
| 4 | nav-secondary (work/film pages) | **Shared** | Today secondary has no mobile toggle/menu at `<768px` (desktop nav hidden, no overlay). Mobile user stuck with back button only. Fix: both `navbar.html` + `navbar-secondary.html` use same shared menu pattern/component. No copy-paste drift. |

### Decision 1 — naming detail (BEM check)

Current pattern: `block__element--modifier` (see `.navbar__inner`, `.btn--primary`, `.container--flush`).

Proposed structure (consistent):

```html
<!-- toggle stays in bar -->
<button class="navbar__toggle btn--icon btn--ghost" aria-controls="site-menu">…</button>

<!-- shared dialog overlay -->
<dialog class="navbar__menu" id="site-menu" aria-label="Navigation">
  <button class="navbar__menu-close btn--icon btn--ghost" aria-label="Close menu">…</button>
  <nav class="navbar__nav navbar__nav--mobile" aria-label="Mobile">
    <ul class="navbar__list">
      <li class="navbar__item"><a href="…">home</a></li>
      …
    </ul>
  </nav>
</dialog>
```

Rules:
- Reuse `.navbar__list`, `.navbar__item` (no `mobile-menu__*` list classes).
- `.navbar__menu` = element of `navbar` block (overlay container). Name says "menu", not "dialog" — but semantics = real `<dialog>`.
- `.navbar__nav--mobile` = modifier on existing nav element.
- `.navbar__menu-close` = element (close button). OK BEM.
- IDs/classes must be same across home + secondary (shared).
- JS hooks by `#site-menu` / `.navbar__toggle` / `.navbar__menu-close`.

## Pending / Open Items / Questions

### Open (need answer)

- [ ] **JS quality source of truth lost.** Plans mention "Oracle results C1,C2,M1-M3,m1-m15" but no list saved. Run Prompt 1 to re-discover + fix, or drop? (Prompt 1 ready below.)
- [ ] **Subagent model broken.** `fixer` failed with `Model unavailable: nvidia/z-ai/glm-5.3`. Fix model routing before dispatch, or run direct.
- [ ] **Visual check (you).** After each batch, you verify pages. No screenshots by agent.

### Known regressions (must fix, found in review)

- [ ] **experience-row 480px wrap broke.** HTML migrated to `.experience-row*`, but `@media (max-width:480px)` still targets `.experience__row/__role/__years`. Mobile wrap lost.
- [ ] **work/film title style drift.** `.section-header__title` grouped with `.page__header` (2rem/medium). Original `.work-title/.film-title` were `--text-lg`/regular. Visual change = bad.

### Cleanup pending (after visual confirm)

- [ ] Remove dead old CSS rules: `.experience__row/__role/__title-primary/__company/__years` (old selectors), `.work-header/.work-title/.film-header/.film-title`, `.page__header/.page__subhead` selectors where unused. Only after HTML/JS refs = 0 and media/theme parity confirmed.
- [ ] Remove remaining `.experience__inner/__title/__list/__view-work` migration leftovers only when safe (some still live in HTML/JS).
- [ ] `js/scripts.js:359` still queries `.experience__view-work` (live). Migrate selector + HTML class when touching that area.

### Not doing (decided out)

- SVG sprite — removed. Inline SVG fine for static no-build site.
- nav-list template injection — low value, skip for now.
- card--project HTML refactor — risky, keep modifiers.
- Force-unified modal JS class — risky. Keep `dialog-util.js` seam; keep separate modal types (privacy modal, project modal, lightbox). Mobile menu is NOT modal type; it is nav menu inside dialog.

## Execution Plan (safe parallel)

### Rule
One writer per file. No two lanes touch same file.

### File ownership map

| File | Lane |
|---|---|
| `css/styles.css` | Lane A (then Lane C) |
| `*.html`, `work/*.html`, `film/*.html`, `assets/components/*.html` | Lane A (then Lane C for nav components) |
| `js/scripts.js` | Lane A (selector fix only) → Lane C (menu rewrite) → Lane D (JS-quality pass) |
| `js/components.js`, `js/dialog-util.js`, `js/umami-helpers.js`, `js/project-modal.js`, `js/lightbox.js`, `js/film.js`, `js/theme-init.js` | Lane B |
| `JS_QUALITY.md` | Lane B |

### Batches

**Batch 1 (parallel):**
- **Lane A** = Prompt 3 (old-class verify + regressions + dead CSS removal safe set). Owns CSS/HTML/scripts.js(selector only).
- **Lane B** = Prompt 1 (JS quality audit+fix), but **skip `js/scripts.js`**. Owns other 7 JS files + `JS_QUALITY.md`.

**Batch 2 (after A+B):**
- **Lane C** = Prompt 2 (menu→nav). Owns `assets/components/navbar.html`, `assets/components/navbar-secondary.html`, `css/styles.css` menu block, `js/scripts.js` menu logic. Apply decisions 1-4.

**Batch 3 (after C):**
- **Lane D** = JS-quality pass on `js/scripts.js` only (post-menu-rewrite).

**After each batch:** you visual check. Then remove more dead CSS aliases if safe.

## Prompts

### Prompt 1 — JS Quality (Lane B)

```text
ROLE: Senior JS reviewer + implementer. Work in /Users/mariano/.local/share/opencode/worktree/0c8b3a/calm-star (v2 branch, static site, no build step, GitHub Pages).

CONTEXT: Vanilla JS portfolio. 8 files, ~2100 LOC:
- js/theme-init.js (29)
- js/components.js (112)
- js/dialog-util.js (38)
- js/umami-helpers.js (196)
- js/project-modal.js (813)
- js/lightbox.js (256)
- js/scripts.js (547)  <-- SKIP in this lane (owned by Lane A/C). Do not touch.
- js/film.js (137)
Read AGENTS.md first.

ALREADY FIXED — do NOT re-flag:
- component injection race (components:loaded event)
- lightbox innerHTML+= replaced with insertAdjacentHTML
- work page missing lightbox/project-modal scripts
- umami init timing

STANDARDS to audit against:
1. Correctness: null/undef deref, DOM query before ready, race (async inject vs consumer), implicit globals, hoist/TDZ, == vs ===, missing guards, swallowed errors.
2. Style consistency: mixed var/const — flag only when bug/readability risk. No mass-rewrite.
3. Security: innerHTML with untrusted/dynamic data (XSS), missing rel=noopener on target=_blank where relevant.
4. Memory/leaks: listeners added without teardown, timers not cleared, observers not disconnected.
5. A11y behavior: focus trap correctness, focus restore, aria-live, Escape, keyboard nav for dialogs/lightbox.
6. Performance: layout thrash, forced reflow, unthrottled scroll/resize.
7. Production hygiene: no console.log (warn/error ok for real failures).

PROCESS:
Phase A — DISCOVER: Read every in-scope JS file fully. Produce findings table: ID (C#/M#/m#), file:line, issue, why matters, risk, fix.
Phase B — RESOLVE: Fix one at a time, smallest safe diff. After each: `node --check <file>`. No behavior change except bug fix. Preserve focus traps + a11y.
Phase C — VERIFY: `for f in js/components.js js/dialog-util.js js/umami-helpers.js js/project-modal.js js/lightbox.js js/film.js js/theme-init.js; do node --check "$f"; done`.
OUTPUT: Write findings+fixes to JS_QUALITY.md. Commit atomically per severity group. Report counts/changes/deferred.
```

### Prompt 2 — Menu → Nav (Lane C, after A+B)

```text
ROLE: Frontend implementer. Work in /Users/mariano/.local/share/opencode/worktree/0c8b3a/calm-star (v2). Read AGENTS.md + V2_NEXT_STEPS.md decisions 1-4.

GOAL: Mobile menu becomes shared navbar menu (dialog container + nav). No "mobile-menu" top-level block.

DECISIONS (locked):
1. Reuse nav/list. BEM-consistent: `.navbar__menu` = dialog overlay element; `.navbar__nav--mobile` modifier; reuse `.navbar__list/.navbar__item`; close = `.navbar__menu-close`. No `.mobile-menu*` classes.
2. Native `<dialog>` + `showModal()` / `close()`.
3. Full screen.
4. Shared across navbar.html and navbar-secondary.html.

IMPLEMENT:
- assets/components/navbar.html: replace mobile-menu div with `<dialog class="navbar__menu" id="site-menu" aria-label="Navigation">` containing close button + `<nav class="navbar__nav navbar__nav--mobile">` + reused list. Toggle gets `aria-controls="site-menu"`.
- assets/components/navbar-secondary.html: add same shared menu + toggle button (currently missing). Keep back button.
- css/styles.css: migrate .mobile-menu* rules to .navbar__menu*; keep full-screen; use dialog[open] / ::backdrop as needed; remove old mobile-menu selectors after parity.
- js/scripts.js: replace custom open/close/focus-trap with dialog.showModal()/close(), Esc handled by dialog, focus return to toggle on close. Keep aria-expanded sync.
- js/components.js: keep injection; no duplicate IDs.

A11Y: focus trap native, Esc native, focus return to toggle, aria-expanded on toggle, aria-controls matches id, no aria-modal hand-roll.
VERIFY: node --check js/scripts.js js/components.js. Serve site. Test home + work + film mobile widths: open/close, Esc, backdrop click (if implemented), link click closes, focus returns, theme toggle still works, no console errors. Desktop unaffected.
ZERO visual change except secondary now gains mobile menu (intentional, per decision 4).
Commit atomic. Report evidence.
```

### Prompt 3 — Old Class Verify + Remove (Lane A)

```text
ROLE: Careful refactor verifier. Work in /Users/mariano/.local/share/opencode/worktree/0c8b3a/calm-star (v2). Read AGENTS.md. ZERO visual change.

FIX FIRST (known regressions):
1. 480px wrap: `.experience-row` / `.experience-row__primary` / `.experience-row__meta` must get same rules as old `.experience__row/__role/__years` in @media (max-width:480px).
2. work/film title drift: `.section-header__title` currently grouped with `.page__header` (2rem, medium). Original `.work-title/.film-title` = --text-lg, regular. Restore original look for work/film (modifier or separate rule). No visual change.

THEN MIGRATE/REMOVE:
- Inventory old classes in css/js/html: experience__row|__role|__title-primary|__company|__years|__inner|__title|__list|__view-work, work-header|work-title|film-header|film-header__top|film-title, page__header|page__subhead.
- LIVE refs (HTML/JS): migrate to new BEM names; keep styles/media/theme parity. Known live: js/scripts.js `.experience__view-work`, index.html `.experience__inner/__title/__list/__view-work`, 404/template may use page__*.
- DEAD refs: delete CSS only after no HTML/JS reference.
- Keep backward-compat only where still referenced; remove when migrated.

VERIFY (evidence required): node --check js/scripts.js. Serve site; load /, /work/, /film/, /404. Console 0 errors. Check 375/480/768/1024/1440. Check light/neutral/dark. Keyboard tab/focus. Compare migrated sections vs previous commit for parity.
Commit atomic. Report: migrated, removed, regressions fixed, evidence.
```

## Next Step (now)

1. Confirm Prompt 1 scope (re-audit JS) — yes/no.
2. Fix subagent model routing (or run lanes direct).
3. Run **Batch 1**: Lane A + Lane B in parallel (disjoint files).
4. You visual check.
5. Run **Batch 2**: Lane C (menu→nav).
6. You visual check.
7. Run **Batch 3**: Lane D (scripts.js quality).
8. Final visual pass + remove last dead aliases.
