(function () {
  "use strict";

  function makePlaceholder() {
    /* fill="#d0d0d0", not "%23d0d0d0": encodeURIComponent() encodes the bare
       "#" to %23 once. Writing %23 by hand double-encoded it to %2523, which
       decodes to the invalid literal "%23d0d0d0" and painted every placeholder
       black. */
    return "data:image/svg+xml," + encodeURIComponent(
      "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"220\" height=\"220\">" +
        "<rect width=\"220\" height=\"220\" fill=\"#d0d0d0\"/>" +
      "</svg>"
    );
  }

  function deriveSlug(src) {
    const basename = src.split("/").pop();
    return basename.replace(/\.\w+$/, "").toLowerCase().replace(/_/g, "-");
  }

  const photos = [
  { src: "../assets/images/film/webp/IMG_0001.webp", alt: "hand holding coffee", lightboxSrc: "../assets/images/film/webp/IMG_0001.webp" },
  { src: "../assets/images/film/webp/IMG_0002.webp", alt: "music express carnival ride", lightboxSrc: "../assets/images/film/webp/IMG_0002.webp" },
  { src: "../assets/images/film/webp/IMG_0003.webp", alt: "lemonade stand at carnival", lightboxSrc: "../assets/images/film/webp/IMG_0003.webp" },
  { src: "../assets/images/film/webp/IMG_0004.webp", alt: "ferris wheel", lightboxSrc: "../assets/images/film/webp/IMG_0004.webp" },
  { src: "../assets/images/film/webp/IMG_0005.webp", alt: "beach shore", lightboxSrc: "../assets/images/film/webp/IMG_0005.webp" },
  { src: "../assets/images/film/webp/IMG_0006.webp", alt: "two coffees on counter", lightboxSrc: "../assets/images/film/webp/IMG_0006.webp" },
  { src: "../assets/images/film/webp/IMG_0007.webp", alt: "all day coffee shop", lightboxSrc: "../assets/images/film/webp/IMG_0007.webp" },
  { src: "../assets/images/film/webp/IMG_0008.webp", alt: "power to the people protest sign", lightboxSrc: "../assets/images/film/webp/IMG_0008.webp" },
  { src: "../assets/images/film/webp/IMG_0009.webp", alt: "carnival ride", lightboxSrc: "../assets/images/film/webp/IMG_0009.webp" },
  { src: "../assets/images/film/webp/IMG_0010.webp", alt: "carnival games", lightboxSrc: "../assets/images/film/webp/IMG_0010.webp" },
  { src: "../assets/images/film/webp/IMG_0011.webp", alt: "no kings protest", lightboxSrc: "../assets/images/film/webp/IMG_0011.webp" },
  { src: "../assets/images/film/webp/IMG_0012.webp", alt: "all day coffee shop ventanita", lightboxSrc: "../assets/images/film/webp/IMG_0012.webp" },
  { src: "../assets/images/film/webp/IMG_0014.webp", alt: "no witchcraft sign on a tree", lightboxSrc: "../assets/images/film/webp/IMG_0014.webp" },
  { src: "../assets/images/film/webp/IMG_0015.webp", alt: "witchcraft behind tree", lightboxSrc: "../assets/images/film/webp/IMG_0015.webp" },
  { src: "../assets/images/film/webp/IMG_0016.webp", alt: "all day coffee shop 2", lightboxSrc: "../assets/images/film/webp/IMG_0016.webp" },
  ];

  function init() {
    const grid = document.getElementById("film-grid");
    if (!grid) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const cell = entry.target;
        const targetImg = cell.querySelector(".film-grid__image");
        if (!targetImg || targetImg.dataset.loaded) return;
        targetImg.dataset.loaded = "true";
        const index = parseInt(cell.dataset.index, 10);
        const photo = photos[index];
        const slug = photo ? deriveSlug(photo.src) : "unknown";
        if (window.Analytics) {
          window.Analytics.track("film:image-enter", { index, slug, alt: photo ? photo.alt : "" });
        }
        const fullSrc = cell.dataset.src;
        const fullImg = new Image();
        fullImg.onload = () => {
            targetImg.src = fullSrc;
            targetImg.classList.remove("film-grid__image--placeholder");
            targetImg.classList.add("film-grid__image--loaded");
            if (fullImg.naturalWidth < fullImg.naturalHeight) {
              targetImg.classList.add("film-grid__image--portrait");
            }
         };
        /* Leave the placeholder: the cell stays focusable and still opens the
           lightbox, and a broken path fails at deploy, not at runtime. */
        fullImg.onerror = () => {
          console.warn("Failed to preload film image:", fullSrc);
        };
        fullImg.src = fullSrc;
        observer.unobserve(cell);
      });
    }, { rootMargin: "200px" });

    photos.forEach((photo, index) => {
      const cell = document.createElement("div");
      cell.className = "film-grid__cell";
      cell.dataset.index = index;
      cell.dataset.src = photo.src;
      cell.dataset.slug = deriveSlug(photo.src);
      cell.dataset.alt = photo.alt;
      cell.tabIndex = 0;
      cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", photo.alt);

      const placeholder = makePlaceholder();
      const img = document.createElement("img");
      img.className = "film-grid__image film-grid__image--placeholder";
      img.src = placeholder;
      img.alt = "";
      img.decoding = "async";

      cell.appendChild(img);
      cell.addEventListener("focus", () => {
        const idx = parseInt(cell.dataset.index, 10);
        const photo = photos[idx];
        const slug = photo ? deriveSlug(photo.src) : "unknown";
        if (window.Analytics) {
          window.Analytics.track("film:cell-focus", { index: idx, slug, alt: photo ? photo.alt : "" });
        }
      });
      observer.observe(cell);
      grid.appendChild(cell);
    });

    grid.addEventListener("click", (e) => {
      const cell = e.target.closest(".film-grid__cell");
      if (!cell) return;
      const index = parseInt(cell.dataset.index, 10);
      const photo = photos[index];
      const slug = photo ? deriveSlug(photo.src) : "unknown";
      if (window.Analytics) {
        window.Analytics.track("film:grid-open", { index, slug, alt: photo ? photo.alt : "" });
        window.Analytics.track(`film-${slug}:open`, { slug, index, alt: photo ? photo.alt : "" });
      }
      window.Lightbox.open({ items: photos, startIndex: index, showNav: true }, { prefix: "film-grid", identity: slug });
    });

    grid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const cell = e.target.closest(".film-grid__cell");
      if (!cell) return;
      e.preventDefault();
      const index = parseInt(cell.dataset.index, 10);
      const photo = photos[index];
      const slug = photo ? deriveSlug(photo.src) : "unknown";
      if (window.Analytics) {
        window.Analytics.track(`film-${slug}:open`, { slug, index, alt: photo ? photo.alt : "" });
      }
      window.Lightbox.open({ items: photos, startIndex: index, showNav: true }, { prefix: "film-grid", identity: slug });
    });

  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
