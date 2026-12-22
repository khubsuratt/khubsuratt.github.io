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
