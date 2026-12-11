# V2 Next Steps — Updated Status

## Completed (verified, committed)

### Batch 1 — JS Quality + Old Class Verify + Remove ✅
- **Prompt 1 (JS Quality):** 7/7 files pass `node --check`; 25 findings (5 Critical, 14 Major, 6 Minor) fixed in commits `31f35c3`, `50b4883`; served site 0 console errors on all 4 pages
- **Prompt 3 (Old Class Verify/Remove):** 2 regressions fixed (experience-row 480px wrap, section-header__title style); dead CSS removed (.hero__*, .project-card__details, .experience__*, .work-header/.film-header/.work-title/.film-title, alias blocks); `node --check` clean; 0 layout/style diffs across themes/breakpoints
- **Commit:** `b8ceb39` (fix: restore migrated component rules and regressions)

### Design System Components ✅ (history)
- **btn:** migrated + styles preserved (zero visual change)
- **container:** CSS + tokens (`--container-max-width`, `--container-padding`, `.container`, `.container--flush`, `.container--narrow`)
- **section-header:** `.section-header`, `.section-header__title`, `.section-header__rule`, `.section-header__subhead`
- **experience-row:** `.experience-row`, `.experience-row__primary`, `.experience-row__title`, `.experience-row__sub`, `.experience-row__meta`
- **modal:** CSS base + tokens (`--modal-width: 480px`, `--modal-backdrop: rgba(0,0,0,0.5)`, `--modal-z-index: 1000`)
- **switch:** `.privacy-switch/.switch` alias (backward compat)
- **WebP:** 11 PNGs → 61 WebP (7.3MB → ~1.5MB); 0 PNGs remaining
- **Accessibility:** tabindex="0" on project card buttons; role="button"+aria-label on 21 images; theme toggle aria-label; film cell alt=""; nested landmarks fixed; active nav link by JS
- **AI blocking:** robots.txt + `noai, noimageai` meta on all 5 pages
- **Head boilerplate:** `template.html` documented as canonical source in AGENTS.md; all 5 pages verified consistent
- **btn migration:** `.hero__view-work-btn` → `.btn .btn--primary`; `.project-card__details` → `.btn .btn--primary`; `.hero__linkedin-btn` → `.btn .btn--secondary`; `.project-modal__nav-btn` → `.btn .btn--secondary`; aliases removed

## Pending (next steps)

### Batch 2 — Mobile Menu → Nav Implementation ⏳
- **Decisions (locked):** 1=C (reuse nav + BEM-consistent), 2=A (native `<dialog>` + showModal()), 3=Full screen, 4=Shared (both navbars)
- **Scope:** Replace separate `.mobile-menu` `<div role="dialog" aria-modal>` in `navbar.html` + `navbar-secondary.html` with shared `<dialog class="navbar__menu">` + `<nav class="navbar__nav navbar__nav--mobile">` structure
- **Files to modify:**
  - `assets/components/navbar.html` — replace mobile-menu div with `<dialog class="navbar__menu" id="site-menu">`; update toggle `aria-controls="site-menu"`
  - `assets/components/navbar-secondary.html` — add same shared menu + toggle button (currently missing at <768px)
  - `css/styles.css` — migrate `.mobile-menu*` → `.navbar__menu*`; `.mobile-menu__nav` → `.navbar__nav--mobile`; responsive rules; `@media print`
  - `js/scripts.js` — replace custom open/close/focus-trap with native `<dialog>` methods: `.navbar__toggle` → `menu.showModal()`, `.navbar__menu-close` → `menu.close()`, Esc closes natively, focus returns to toggle on close, link clicks close menu + reset `aria-expanded`
- **Evidence needed:** `node --check` all JS; served site 0 console errors on all 4 pages; mobile widths tested (375/480/768/1024/1440px); themes light/neutral/dark checked; keyboard (tab/focus/Escape); desktop nav unchanged; secondary now gains mobile menu (intentional per decision 4)
- **Not yet started** on current branch

### Batch 3 — scripts.js JS-Quality Pass ⏳
- **Scope:** JS-quality fixes on `js/scripts.js` post-menu-rewrite (the 7 files from Prompt 1 are already done; scripts.js was deferred)
- **Not yet started** — after Batch 2

### Visual Verification (you) ⏳
- Required after each batch
- Run `npx serve .` → visit `/`, `/work/`, `/film/`, `/404`; check console = 0 errors; test theme toggle, responsive breakpoints, keyboard tab/focus
- Not yet done for Batch 2 or Batch 3

## Current Branch State
- **v2** — 28 commits ahead of main (all pushed to `origin/v2`)
- **Verified:** all JS pass `node --check`; all pages 0 console errors; WebP 61/0 PNG; design tokens live; accessibility fixes applied; AI blocking; head boilerplate formalized; dead CSS cleaned; btn migration; component CSS/tokens; Batch 1 JS quality + regressions
- **Pending:** Batch 2 (mobile menu → nav), Batch 3 (scripts.js quality pass), your visual verification after each

## Next Step
**Ready to start Batch 2.** I can dispatch a fixer lane to implement the mobile menu → nav changes per decisions 1-4, or you can apply the changes directly. After Batch 2, you visual verify, then Batch 3 (scripts.js quality), then final visual verification, then PR from v2 to main.

**Ready? Say "go" for Batch 2.**
