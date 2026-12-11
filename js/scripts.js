/**
 * Minimal vanilla JS for the coming-soon landing page.
 * Theme toggle with localStorage and prefers-color-scheme support.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "theme";
  const html = document.documentElement;
  const THEME_ORDER = ["light", "neutral", "dark"];

  function setTheme(theme) {
    html.setAttribute("data-theme", theme);
    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
      toggle.setAttribute("aria-label", `Theme: ${theme} — activate for ${nextTheme}`);
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures: quota exhaustion on write, or blocked/partitioned storage.
    }
  }

  function init() {
    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        const current = html.getAttribute("data-theme") || "light";
        const currentIndex = THEME_ORDER.indexOf(current);
        const nextIndex = (currentIndex + 1) % THEME_ORDER.length;
        setTheme(THEME_ORDER[nextIndex]);
        if (window.Analytics) {
          window.Analytics.track(`theme-toggle:${THEME_ORDER[nextIndex]}`, { theme: THEME_ORDER[nextIndex] });
        }
      });
    }
    // Initialize mobile menu and navbar tracking after components loaded
    initInjectedComponents();
    initTracking();
    // Add accessibility attributes to project card images
    document.querySelectorAll('.project-card__image[tabindex="0"]').forEach(img => {
      img.setAttribute('role', 'button');
      const alt = img.getAttribute('alt') || 'project image';
      img.setAttribute('aria-label', 'Open image: ' + alt);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("components:loaded", init);
  } else {
    // Components may already be loaded if script runs late
    if (document.querySelector(".theme-toggle")) {
      init();
    } else {
      document.addEventListener("components:loaded", init);
    }
  }

  /* ---------- Custom cursor ---------- */
  const cursor = document.querySelector(".cursor");
  let mouseX = 0;
  let mouseY = 0;
  let cursorX = window.innerWidth;
  let cursorY = window.innerHeight;
  let currentScale = 1;
  let targetScale = 1;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const scaleLerpFactor = prefersReducedMotion ? 1 : 0.15;

  function updateTargetScale() {
    const isActive = cursor.classList.contains("cursor--active");
    const isHover = cursor.classList.contains("cursor--hover");
    const isText = cursor.classList.contains("cursor--text");
    const isExpand = cursor.classList.contains("cursor--expand");

    if (isExpand) {
      targetScale = isActive ? 0.9 : 1;
    } else if (isHover) {
      targetScale = isActive ? 0.5 : 0.6;
    } else if (isText) {
      targetScale = isActive ? 0.64 : 0.8;
    } else {
      targetScale = isActive ? 0.8 : 1;
    }
  }

  if (cursor && window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    document.addEventListener("mouseover", (e) => {
      const t = e.target;
      if (t.closest(".project-modal__image")) {
        cursor.classList.add("cursor--expand");
        cursor.classList.remove("cursor--hover", "cursor--text");
      } else if (t.closest("a, button, .project-card__image-wrapper, .film-grid__cell")) {
        cursor.classList.add("cursor--hover");
        cursor.classList.remove("cursor--text", "cursor--expand");
      } else if (
        t.closest(
          "p, h1, h2, h3, h4, h5, h6, li, figcaption, blockquote, label",
        )
      ) {
        cursor.classList.add("cursor--text");
        cursor.classList.remove("cursor--hover", "cursor--expand");
      } else {
        cursor.classList.remove("cursor--hover", "cursor--text", "cursor--expand");
      }
      updateTargetScale();
    });

    function animateCursor() {
      const dx = mouseX - cursorX;
      const dy = mouseY - cursorY;
      cursorX += dx * 0.5;
      cursorY += dy * 0.5;
      cursor.style.setProperty("--translate-x", `${cursorX}px`);
      cursor.style.setProperty("--translate-y", `${cursorY}px`);

      const scaleDelta = targetScale - currentScale;
      currentScale += scaleDelta * scaleLerpFactor;
      cursor.style.setProperty("--cursor-scale", currentScale);

      requestAnimationFrame(animateCursor);
    }
    animateCursor();
    document.body.classList.add("custom-cursor-active");

    document.addEventListener("mousedown", () => {
      if (cursor) {
        cursor.classList.add("cursor--active");
        updateTargetScale();
      }
    });

    document.addEventListener("mouseup", () => {
      if (cursor) {
        cursor.classList.remove("cursor--active");
        updateTargetScale();
      }
    });
  }

   function initInjectedComponents() {
     /* ---------- Mobile menu ---------- */
     const mobileMenuToggle = document.querySelector(".navbar__toggle");
     const mobileMenuClose = document.querySelector(".mobile-menu__close");
     const mobileMenu = document.getElementById("mobile-menu");

     if (mobileMenuToggle && mobileMenuClose && mobileMenu) {
       /* The background the menu makes inert while it is open. #mobile-menu is a
          direct child of <body>, a sibling of both of these, so inerting them
          cannot reach the dialog. The navbar is deliberately NOT in this list:
          .navbar__toggle lives there and closeMenu() calls .focus() on it, which
          is a silent no-op inside an inert region and would strand focus on
          body. The same holds for the .skip-link, the privacy modal and any
          other body-level sibling. */
       const MOBILE_MENU_INERT_TARGETS = ["#main-content", ".footer"];

       function setBackgroundInert(isInert) {
         MOBILE_MENU_INERT_TARGETS.forEach((selector) => {
           const el = document.querySelector(selector);
           if (!el) return;
           if (isInert) {
             el.setAttribute("inert", "");
           } else {
             el.removeAttribute("inert");
           }
         });
       }

       function closeMenu() {
         /* Every exit path — close button, backdrop, Escape — funnels through
            here, so this is the single place the attribute has to be cleared.
            The transitionend handler and the hideTimer callback below do not
            call closeMenu() and must not be relied on for cleanup. */
         setBackgroundInert(false);
         mobileMenu.classList.remove("mobile-menu--open");
         menuShouldBeOpen = false;
         mobileMenuToggle.setAttribute("aria-expanded", "false");
         mobileMenuToggle.setAttribute("aria-label", "Open menu");
         document.body.style.overflow = "";
         mobileMenuToggle.focus();
         if (hideTimer) clearTimeout(hideTimer);
         hideTimer = setTimeout(() => {
           hideTimer = null;
           if (!mobileMenu.classList.contains("mobile-menu--open")) {
             mobileMenu.hidden = true;
           }
         }, HIDE_FALLBACK_MS);
         if (window.Analytics) {
           window.Analytics.track("mobile-nav:close", { open: false });
         }
       }

       const HIDE_FALLBACK_MS = 300;
       let hideTimer = null;
       let menuShouldBeOpen = false;

       function openMenu() {
         if (hideTimer) {
           clearTimeout(hideTimer);
           hideTimer = null;
         }
         mobileMenu.hidden = false;
         menuShouldBeOpen = true;
         requestAnimationFrame(() => {
           /* A close in the same frame must not be undone by this callback. */
           if (menuShouldBeOpen) mobileMenu.classList.add("mobile-menu--open");
         });
         mobileMenuToggle.setAttribute("aria-expanded", "true");
         mobileMenuToggle.setAttribute("aria-label", "Close menu");
         document.body.style.overflow = "hidden";
         setBackgroundInert(true);
         mobileMenuClose.focus();
         if (window.Analytics) {
           window.Analytics.track("mobile-nav:open", { open: true });
         }
       }

       mobileMenu.addEventListener("transitionend", (e) => {
         if (
           e.target === mobileMenu &&
           !mobileMenu.classList.contains("mobile-menu--open")
         ) {
           if (hideTimer) {
             clearTimeout(hideTimer);
             hideTimer = null;
           }
           mobileMenu.hidden = true;
         }
       });

       mobileMenuToggle.addEventListener("click", openMenu);
       mobileMenuClose.addEventListener("click", closeMenu);

       mobileMenu.addEventListener("click", (e) => {
         if (e.target === mobileMenu) {
           closeMenu();
         }
       });

       document.addEventListener("keydown", (e) => {
         if (
           e.key !== "Escape" ||
           !mobileMenu.classList.contains("mobile-menu--open")
         )
           return;
         e.preventDefault();
         closeMenu();
       });

       mobileMenu.addEventListener("keydown", (e) => {
         if (
           e.key !== "Tab" ||
           !mobileMenu.classList.contains("mobile-menu--open")
         )
           return;
         /* Same hidden-subtree filter as the lightbox and project modal
            (lightbox.js, project-modal.js): FOCUSABLE_SELECTOR screens out a
            removed tabindex only, so a button that is `hidden` while the menu is
            open would still land in the cycle. Test the attribute, not
            getComputedStyle — .btn--icon sets display:inline-flex and beats the
            UA [hidden] rule, so a computed-style check reports these buttons as
            visible and the filter silently does nothing. If the menu itself is
            hidden, every element filters out, length is 0, and the early return
            below handles it exactly as before. */
         const focusable = Array.from(
           mobileMenu.querySelectorAll(window.DialogUtil.FOCUSABLE_SELECTOR)
         ).filter((el) => !el.closest("[hidden]"));
         if (focusable.length === 0) return;
         const first = focusable[0];
         const last = focusable[focusable.length - 1];
         if (e.shiftKey && document.activeElement === first) {
           e.preventDefault();
           last.focus();
         } else if (!e.shiftKey && document.activeElement === last) {
           e.preventDefault();
           first.focus();
         }
       });

       const mobileNavLinks = mobileMenu.querySelectorAll(".mobile-menu__list a");
       mobileNavLinks.forEach((link) => {
         link.addEventListener("click", () => {
           const to = getDestination(link.getAttribute("href"));
           const from = getPageFromPath();
           if (window.Analytics) {
             window.Analytics.track(`mobile-nav:${from}-${to}`, { from, to });
           }
         });
       });
     }

      /* ---------- Navigation tracking ---------- */
     const navbarList = document.querySelector(".navbar__list");
     let currentPage = "home";

     function pageFromPath(pathname) {
       const path = (pathname || "").replace(/\/+$/, "");
       if (path === "" || path === "/index.html") return "home";
       const segment = path.split("/").pop();
       return ["home", "work", "film"].includes(segment) ? segment : "unknown";
     }

     function getPageFromPath() {
       return pageFromPath(window.location.pathname);
     }

     /* Resolve the href instead of pattern-matching it: both secondary-navbar
        and home-navbar hrefs are page-relative, so "./" is /work/ from the work
        page and /film/ from the film page. String tests on the raw href scored
        every click from a subpage as "home". */
     function getDestination(href) {
       if (!href) return "unknown";
       try {
         return pageFromPath(new URL(href, window.location.href).pathname);
       } catch (e) {
         return "unknown";
       }
     }

     if (navbarList) {
       currentPage = getPageFromPath();
       navbarList.addEventListener("click", (e) => {
         const link = e.target.closest("a");
         if (!link) return;
         const dest = getDestination(link.getAttribute("href"));
         if (dest === "unknown") return;
         if (dest === currentPage && dest !== "home") return;
         if (currentPage === "unknown") return;
         if (window.Analytics && typeof window.Analytics.track === "function") {
           if (dest === currentPage && dest === "home") {
             window.Analytics.track("nav:home-click", {});
           } else {
             window.Analytics.track(`nav:${currentPage}-${dest}`, { from: currentPage });
           }
         }
         if (dest !== currentPage) {
           currentPage = dest;
         }
       });
     }



   }

  /* ---------- Click tracking ----------
     Runs from init(), i.e. after components:loaded. The navbar and footer are
     fetched fragments, so the logo links do not exist while this file is being
     parsed: the old top-level version bound nothing and every logo event was
     dead. Injected nodes exist here. */
  function initTracking() {
    const skipLink = document.querySelector(".skip-link");
    if (skipLink) {
      skipLink.addEventListener("click", () => {
        if (window.Analytics) {
          window.Analytics.track("nav:skip-link");
        }
      });
    }

    /* Scoped to the LinkedIn anchor. A bare ".btn.btn--secondary" also matches
       the project modal's PREVIOUS/NEXT controls once that dialog exists, and
       would then track hero clicks on the work page. */
    const linkedinLink = document.querySelector('a.btn--secondary[href*="linkedin"]');
    if (linkedinLink) {
      linkedinLink.addEventListener("click", () => {
        if (window.Analytics) {
          window.Analytics.track("hero:linkedin");
        }
      });
    }

    const navbarLogo = document.querySelector(".navbar__logo");
    if (navbarLogo) {
      navbarLogo.addEventListener("click", () => {
        if (window.Analytics) {
          window.Analytics.track("logo:click", { location: "navbar" });
        }
      });
    }

    const footerLogo = document.querySelector(".footer__logo");
    if (footerLogo) {
      footerLogo.addEventListener("click", () => {
        if (window.Analytics) {
          window.Analytics.track("logo:click", { location: "footer" });
        }
      });
    }

    /* GitHub Pages serves 404.html at the requested URL, so the pathname is
       never "/404". .page__link exists only on that document. The logo clicks
       there are already covered by the two handlers above. */
    const homeLink = document.querySelector(".page__link");
    if (homeLink) {
      if (window.Analytics) {
        window.Analytics.track("404-page:visit", { referrer: document.referrer });
      }

      homeLink.addEventListener("click", () => {
        if (window.Analytics) {
          window.Analytics.track("404-nav:home-click", {});
        }
      });
    }
  }

  /* ---------- Scroll depth tracking ---------- */
  const SCROLL_THRESHOLDS = [25, 50, 75, 100];
  const firedThresholds = new Set();
  function checkScrollDepth() {
    if (firedThresholds.size === SCROLL_THRESHOLDS.length) return;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollableHeight <= 0) return;
    const percent = Math.round((window.scrollY / scrollableHeight) * 100);
    SCROLL_THRESHOLDS.forEach((threshold) => {
      if (percent >= threshold && !firedThresholds.has(threshold)) {
        firedThresholds.add(threshold);
        if (window.Analytics) {
          window.Analytics.track(`scroll-past-${threshold}`, { percent: threshold });
        }
      }
    });
  }
  /* Reading scrollHeight forces layout, so run at most once per frame. */
  let scrollTicking = false;
  function onScrollDepth() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      checkScrollDepth();
    });
  }
  window.addEventListener("scroll", onScrollDepth, { passive: true });

  /* ---------- Work page: filter ---------- */
  const filterPills = document.querySelectorAll(".filter-pill");

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => {
        p.classList.remove("filter-pill--active");
        p.setAttribute("aria-pressed", "false");
      });
      pill.classList.add("filter-pill--active");
      pill.setAttribute("aria-pressed", "true");
      const filterValue = pill.dataset.keyword;
      /* A pill without data-keyword would otherwise hide every card. */
      if (!filterValue) return;
      document.querySelectorAll(".project-card").forEach((card) => {
        const keywordsStr = card.dataset.keywords || "";
        const keywords = keywordsStr ? keywordsStr.split(/\s+/).filter(Boolean) : [];
        card.classList.toggle(
          "filter-hidden",
          filterValue !== "all" && !keywords.includes(filterValue),
        );
      });
      const statusEl = document.getElementById("filter-status");
      if (statusEl) {
        statusEl.textContent = filterValue === "all" ? "Showing all projects" : `Showing ${filterValue} projects`;
      }
      if (window.Analytics && typeof window.Analytics.track === "function") {
        window.Analytics.track(`filter:${filterValue}`, { filter: filterValue });
      }
    });
  });

  /* ---------- Work page: year sort ---------- */
  const projectGrid = document.getElementById("projects-grid");
  if (projectGrid) {
    const projectCards = Array.from(
      projectGrid.querySelectorAll(".project-card"),
    );
    projectCards.sort(
      (a, b) => (parseInt(b.dataset.year, 10) || 0) - (parseInt(a.dataset.year, 10) || 0),
    );
    projectCards.forEach((card) => projectGrid.appendChild(card));
  }

  /* ---------- Lightbox ---------- */
  const projectsGrid = document.getElementById("projects-grid");
  if (projectsGrid) {
function openLightboxForElement(el) {
    const card = el.closest(".project-card");
    if (card && card.dataset.details) return;
    /* work/ loads lightbox.js after this file; a missing Lightbox would be a
       TypeError on click instead of a no-op. */
    if (!window.Lightbox || typeof window.Lightbox.open !== "function") return;
    const slug = (card && card.dataset.slug) || "unknown";
    if (window.Analytics && typeof window.Analytics.track === "function") {
      window.Analytics.track(`project-${slug}:open`, { slug });
    }
    const itemVideo = el.dataset.video || null;
    const items = [{
      src: el.dataset.full || el.src,
      alt: el.alt,
      video: itemVideo
    }];
    window.Lightbox.open({ items, startIndex: 0, showNav: false }, { prefix: "project-card", identity: slug });
  }

    projectsGrid.addEventListener("click", (e) => {
      const img = e.target.closest(".project-card__image");
      if (!img) return;
      openLightboxForElement(img);
    });

    projectsGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const img = e.target.closest(".project-card__image");
      if (!img) return;
      const card = img.closest(".project-card");
      e.preventDefault();
      if (card && card.dataset.details) {
        /* project-modal.js wires the detail control through a delegated
           document click handler, and `open` is not exposed globally, so
           activating the real button reuses that exact path and its
           "button" analytics trigger instead of duplicating it. */
        const detailsBtn = card.querySelector(
          ".btn.btn--primary[data-project-id]",
        );
        if (detailsBtn) detailsBtn.click();
        return;
      }
      openLightboxForElement(img);
    });
  }

  /* ---------- Work page: project card visibility ---------- */
  if ("IntersectionObserver" in window) {
    const cardObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        const projectId = card.dataset.details || card.dataset.slug || "unknown";
        const slug = card.dataset.slug || "unknown";
        const company = card.dataset.company || "";
        const year = card.dataset.year || "";
        if (window.Analytics) {
          window.Analytics.track("project-card:visible", { projectId, slug, company, year });
        }
        cardObserver.unobserve(card);
      });
    }, { threshold: 0.5 });

    document.querySelectorAll(".project-card").forEach((card) => cardObserver.observe(card));
  }
})();
