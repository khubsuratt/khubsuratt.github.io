/* ============================================================
   House of Priest — Khubsurat (M3 Expressive Interactions)
   ============================================================ */

(() => {
  "use strict";

  /* ---------- Light / Dark Theme Toggle ---------- */
  const html = document.documentElement;
  const themeBtn = document.getElementById("themeToggle");
  const THEME_KEY = "hop_m3_theme";

  const applyTheme = (theme) => {
    html.setAttribute("data-theme", theme);
    if (!themeBtn) return;
    const moon = themeBtn.querySelector(".icon-moon");
    const sun = themeBtn.querySelector(".icon-sun");
    if (moon) moon.toggleAttribute("hidden", theme === "dark");
    if (sun) sun.toggleAttribute("hidden", theme !== "dark");
  };

  applyTheme(localStorage.getItem(THEME_KEY) || "light");

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  /* ---------- Multi-Browse Carousel Arrows ---------- */
  const car = document.getElementById("m3Carousel");
  const prev = document.getElementById("carPrev");
  const next = document.getElementById("carNext");
  if (car) {
    const step = () => Math.max(260, car.clientWidth * 0.65);
    if (prev) prev.addEventListener("click", () => car.scrollBy({ left: -step(), behavior: "smooth" }));
    if (next) next.addEventListener("click", () => car.scrollBy({ left: step(), behavior: "smooth" }));
  }

  /* ---------- Restock Notify Dialog (shares same localStorage key as main site!) ---------- */
  const dialog = document.getElementById("m3NotifyDialog");
  const closeBtn = document.getElementById("m3NotifyClose");
  const form = document.getElementById("m3NotifyForm");
  const input = document.getElementById("m3NotifyInput");
  const err = document.getElementById("m3NotifyError");
  const savedBox = document.getElementById("m3NotifySaved");
  const savedVal = document.getElementById("m3SavedVal");
  const resetBtn = document.getElementById("m3ResetBtn");
  const STORAGE_KEY = "hop_khubsurat_restock_contact";

  const openModal = () => {
    if (!dialog) return;
    if (err) err.textContent = "";
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && form && savedBox && savedVal) {
      form.hidden = true;
      savedBox.hidden = false;
      savedVal.textContent = existing;
    } else if (form && savedBox) {
      form.hidden = false;
      savedBox.hidden = true;
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  };

  const closeModal = () => {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };

  document.querySelectorAll("[data-open-notify]").forEach((b) => b.addEventListener("click", openModal));
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (dialog) dialog.addEventListener("click", (e) => { if (e.target === dialog) closeModal(); });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      if (form && savedBox) {
        form.hidden = false;
        savedBox.hidden = true;
        if (input) { input.value = ""; input.focus(); }
      }
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (input ? input.value : "").trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^\+?[\d\s\-()]{10,15}$/.test(val) || /^@[a-zA-Z0-9._]{2,30}$/.test(val);
      if (!ok) {
        if (err) err.textContent = "Enter a valid email, WhatsApp number, or @Instagram handle.";
        return;
      }
      if (err) err.textContent = "";
      localStorage.setItem(STORAGE_KEY, val);
      form.hidden = true;
      savedBox.hidden = false;
      savedVal.textContent = val;
    });
  }
})();

/* ---------- Social Media Wall Filter + Expressive Lightbox ---------- */
(() => {
  const chips = Array.from(document.querySelectorAll(".m3-filter-chip"));
  const cards = Array.from(document.querySelectorAll(".m3-mcard"));
  const lb = document.getElementById("m3Lightbox");
  const lbImg = document.getElementById("m3LbImg");
  const lbBadge = document.getElementById("m3LbBadge");
  const lbTitle = document.getElementById("m3LbTitle");
  const lbCaption = document.getElementById("m3LbCaption");
  const lbLink = document.getElementById("m3LbLink");
  const lbClose = document.getElementById("m3LbClose");
  const lbPrev = document.getElementById("m3LbPrev");
  const lbNext = document.getElementById("m3LbNext");

  if (!cards.length) return;

  let activeFilter = "all";
  let currentIdx = 0;

  const getVisibleCards = () => cards.filter((c) => !c.classList.contains("is-filtered-out"));

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeFilter = chip.getAttribute("data-filter") || "all";
      chips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", active ? "true" : "false");
      });
      cards.forEach((card) => {
        const plats = (card.getAttribute("data-platforms") || "").split(/\s+/);
        const show = activeFilter === "all" || plats.includes(activeFilter);
        card.classList.toggle("is-filtered-out", !show);
      });
    });
  });

  const renderLb = (card) => {
    if (!lb || !card) return;
    lbImg.src = card.getAttribute("data-src") || "";
    lbImg.alt = card.getAttribute("data-title") || "Khubsurat media";
    lbBadge.textContent = card.getAttribute("data-badges") || "House of Priest";
    lbTitle.textContent = card.getAttribute("data-title") || "Khubsurat";
    lbCaption.textContent = card.getAttribute("data-caption") || "";
    const href = card.getAttribute("data-link") || "https://www.instagram.com/houseofpriest/";
    lbLink.href = href;
    if (href.startsWith("#")) {
      lbLink.removeAttribute("target");
      lbLink.textContent = "Jump to section ↓";
    } else {
      lbLink.target = "_blank";
      lbLink.rel = "noopener noreferrer";
      lbLink.textContent = "Open original post ↗";
    }
  };

  const openLb = (card) => {
    const visible = getVisibleCards();
    currentIdx = Math.max(0, visible.indexOf(card));
    renderLb(visible[currentIdx]);
    if (typeof lb.showModal === "function") lb.showModal();
    else lb.setAttribute("open", "");
  };

  const stepLb = (dir) => {
    const visible = getVisibleCards();
    if (!visible.length) return;
    currentIdx = (currentIdx + dir + visible.length) % visible.length;
    renderLb(visible[currentIdx]);
  };

  cards.forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest("[data-open-notify]")) return;
      openLb(card);
    });
  });

  if (lbClose) lbClose.addEventListener("click", () => lb.close());
  if (lbPrev) lbPrev.addEventListener("click", () => stepLb(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepLb(1));
  if (lb) {
    lb.addEventListener("click", (e) => {
      if (e.target === lb) lb.close();
    });
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") stepLb(-1);
      if (e.key === "ArrowRight") stepLb(1);
    });
    // Close lightbox when clicking Notify inside it so Notify modal opens cleanly on top
    lb.querySelectorAll("[data-open-notify]").forEach((btn) => {
      btn.addEventListener("click", () => lb.close());
    });
  }
})();

/* Wire spotlight DM button directly to Lightbox card #7 */
(() => {
  const zoomBtn = document.getElementById("proofZoomBtn");
  const reviewCard = document.querySelector('.m3-mcard[data-index="7"]');
  if (zoomBtn && reviewCard) {
    zoomBtn.addEventListener("click", () => reviewCard.click());
  }
})();
