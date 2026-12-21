/* ============================================================
   House of Priest — Khubsurat Storefront Interactions
   ============================================================ */

(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Fixed Header: Solid on scroll & hide on scroll-down ---------- */
  const topnav = document.getElementById("topnav");
  let lastY = window.scrollY;
  let ticking = false;

  const updateNav = () => {
    const y = window.scrollY;
    if (topnav) {
      topnav.classList.toggle("is-solid", y > 48);
      if (y > 220 && y > lastY + 4) {
        topnav.classList.add("is-hidden");
      } else if (y < lastY - 4 || y <= 140) {
        topnav.classList.remove("is-hidden");
      }
    }
    lastY = y;
    ticking = false;
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(updateNav);
      ticking = true;
    }
  }, { passive: true });
  updateNav();

  /* ---------- Cinematic Scroll-Pinned Hero + Autoplay Storyboard + Mist Particles ---------- */
  const heroScroll = document.getElementById("hero");
  const heroFrames = Array.from(document.querySelectorAll(".hero-frame"));
  const heroClaims = Array.from(document.querySelectorAll(".hero-claim"));
  const heroChaps = Array.from(document.querySelectorAll(".hero-chap"));
  const heroAutoBtn = document.getElementById("heroAutoBtn");
  const heroAutoLabel = document.getElementById("heroAutoLabel");

  if (heroScroll && heroFrames.length) {
    const TOTAL = heroFrames.length;
    const AUTO_DURATION = 4200; // ms per chapter during auto-play
    let activeIdx = 0;
    let autoPlaying = !prefersReducedMotion;
    let chapterStart = performance.now();
    let rafId = null;

    const showFrame = (idx, progressWithin = 1) => {
      const clamped = Math.max(0, Math.min(TOTAL - 1, idx));
      activeIdx = clamped;
      heroFrames.forEach((f, i) => f.classList.toggle("is-active", i === clamped));
      heroClaims.forEach((c, i) => c.classList.toggle("is-active", i === clamped));
      heroChaps.forEach((ch, i) => {
        ch.classList.toggle("is-active", i === clamped);
        ch.classList.toggle("is-done", i < clamped);
        ch.setAttribute("aria-selected", i === clamped ? "true" : "false");
        const bar = ch.querySelector(".hero-chap-bar i");
        if (bar) {
          if (i < clamped) {
            bar.style.width = "100%";
          } else if (i === clamped) {
            bar.style.width = `${Math.max(4, Math.min(100, progressWithin * 100))}%`;
          } else {
            bar.style.width = "0%";
          }
        }
      });
    };

    const syncAutoUI = () => {
      if (!heroAutoBtn) return;
      const pauseIcon = heroAutoBtn.querySelector(".icon-pause");
      const playIcon = heroAutoBtn.querySelector(".icon-play");
      if (pauseIcon) pauseIcon.toggleAttribute("hidden", !autoPlaying);
      if (playIcon) playIcon.toggleAttribute("hidden", autoPlaying);
      if (heroAutoLabel) heroAutoLabel.textContent = autoPlaying ? "Auto" : "Play";
      heroAutoBtn.setAttribute("aria-label", autoPlaying ? "Pause film sequence" : "Play film sequence");
    };

    const getScrollProgress = () => {
      const rect = heroScroll.getBoundingClientRect();
      const maxScroll = Math.max(1, heroScroll.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, -rect.top);
      return { raw: scrolled, progress: Math.max(0, Math.min(1, scrolled / maxScroll)), inHero: rect.bottom > window.innerHeight * 0.35 };
    };

    const tickAuto = (now) => {
      const { raw, inHero } = getScrollProgress();
      if (autoPlaying && raw < 24 && inHero) {
        const elapsed = now - chapterStart;
        if (elapsed >= AUTO_DURATION) {
          chapterStart = now;
          showFrame((activeIdx + 1) % TOTAL, 0);
        } else {
          showFrame(activeIdx, elapsed / AUTO_DURATION);
        }
      }
      if (autoPlaying) {
        rafId = window.requestAnimationFrame(tickAuto);
      }
    };

    const startAuto = () => {
      if (prefersReducedMotion) return;
      autoPlaying = true;
      chapterStart = performance.now();
      syncAutoUI();
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(tickAuto);
    };

    const stopAuto = () => {
      autoPlaying = false;
      syncAutoUI();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener("scroll", () => {
      const { raw, progress, inHero } = getScrollProgress();
      if (raw >= 24 && inHero) {
        const scaled = progress * TOTAL;
        const idx = Math.min(TOTAL - 1, Math.floor(scaled));
        const within = idx === TOTAL - 1 ? 1 : scaled - idx;
        showFrame(idx, within);
      } else if (raw < 24 && !autoPlaying) {
        showFrame(activeIdx, 1);
      }
    }, { passive: true });

    heroChaps.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-go-frame") || "0");
        chapterStart = performance.now();
        showFrame(idx, autoPlaying ? 0.05 : 1);
      });
    });

    if (heroAutoBtn) {
      heroAutoBtn.addEventListener("click", () => {
        if (autoPlaying) {
          stopAuto();
        } else {
          const { raw } = getScrollProgress();
          if (raw >= 24) {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
          }
          startAuto();
        }
      });
    }

    // Subtle floating golden/cobalt mist motes canvas
    const canvas = document.getElementById("heroParticles");
    if (canvas && !prefersReducedMotion) {
      const ctx = canvas.getContext("2d");
      let w = 0;
      let h = 0;
      const motes = [];
      const COUNT = 38;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.max(1, w * dpr);
        canvas.height = Math.max(1, h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const seed = () => {
        motes.length = 0;
        for (let i = 0; i < COUNT; i++) {
          motes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.9 + Math.random() * 2.2,
            vx: (Math.random() - 0.5) * 0.22,
            vy: -0.15 - Math.random() * 0.35,
            a: 0.16 + Math.random() * 0.42,
            gold: Math.random() > 0.38,
          });
        }
      };

      resize();
      seed();
      window.addEventListener("resize", () => {
        resize();
        seed();
      });

      const drawMotes = () => {
        const { inHero } = getScrollProgress();
        if (inHero) {
          ctx.clearRect(0, 0, w, h);
          for (const m of motes) {
            m.x += m.vx;
            m.y += m.vy;
            if (m.y < -10) {
              m.y = h + 10;
              m.x = Math.random() * w;
            }
            if (m.x < -10) m.x = w + 10;
            if (m.x > w + 10) m.x = -10;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fillStyle = m.gold
              ? `rgba(240, 217, 138, ${m.a})`
              : `rgba(185, 212, 255, ${m.a * 0.85})`;
            ctx.fill();
          }
        }
        window.requestAnimationFrame(drawMotes);
      };
      window.requestAnimationFrame(drawMotes);
    }

    showFrame(0, autoPlaying ? 0.04 : 1);
    syncAutoUI();
    if (autoPlaying) startAuto();
  }

  /* ---------- Scroll Reveal Observer ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Product Gallery (Scroll-snap + Arrows + Dots + Thumbs) ---------- */
  const track = document.getElementById("galleryTrack");
  const prevBtn = document.getElementById("galleryPrev");
  const nextBtn = document.getElementById("galleryNext");
  const dotsWrap = document.getElementById("galleryDots");
  const thumbsWrap = document.getElementById("galleryThumbs");

  if (track) {
    const slides = Array.from(track.querySelectorAll(".gallery-slide"));
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll(".gallery-dot")) : [];
    const thumbs = thumbsWrap ? Array.from(thumbsWrap.querySelectorAll(".gallery-thumb")) : [];
    let current = 0;

    const setActive = (idx) => {
      current = Math.max(0, Math.min(slides.length - 1, idx));
      dots.forEach((d, i) => {
        d.classList.toggle("is-active", i === current);
        d.setAttribute("aria-current", i === current ? "true" : "false");
      });
      thumbs.forEach((t, i) => {
        t.classList.toggle("is-active", i === current);
        t.setAttribute("aria-current", i === current ? "true" : "false");
      });
      if (prevBtn) prevBtn.disabled = current === 0;
      if (nextBtn) nextBtn.disabled = current === slides.length - 1;
    };

    const goTo = (idx) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      track.scrollTo({
        left: clamped * track.clientWidth,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      setActive(clamped);
    };

    if (prevBtn) prevBtn.addEventListener("click", () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goTo(current + 1));

    dots.forEach((dot, idx) => dot.addEventListener("click", () => goTo(idx)));
    thumbs.forEach((thumb, idx) => thumb.addEventListener("click", () => goTo(idx)));

    let scrollTimer;
    track.addEventListener("scroll", () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        if (track.clientWidth > 0) {
          setActive(Math.round(track.scrollLeft / track.clientWidth));
        }
      }, 60);
    }, { passive: true });

    window.addEventListener("resize", () => {
      track.scrollTo({ left: current * track.clientWidth, behavior: "auto" });
    });

    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") goTo(current - 1);
      if (e.key === "ArrowRight") goTo(current + 1);
    });

    setActive(0);
  }

  /* ---------- How To Use Video Player (iPhone Mockup Controls) ---------- */
  const video = document.getElementById("howVideo");
  const playOverlay = document.getElementById("howPlayOverlay");
  const toggleBtn = document.getElementById("howToggleBtn");
  const muteBtn = document.getElementById("howMuteBtn");
  const seekBar = document.getElementById("howSeek");

  if (video) {
    const iconPlay = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    const iconPause = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
    const iconMuted = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    const iconUnmuted = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';

    const syncUI = () => {
      const playing = !video.paused && !video.ended;
      if (playOverlay) playOverlay.classList.toggle("is-hidden", playing);
      if (toggleBtn) {
        toggleBtn.innerHTML = playing ? iconPause : iconPlay;
        toggleBtn.setAttribute("aria-label", playing ? "Pause video" : "Play video");
      }
      if (muteBtn) {
        muteBtn.innerHTML = video.muted ? iconMuted : iconUnmuted;
        muteBtn.setAttribute("aria-label", video.muted ? "Unmute video" : "Mute video");
      }
    };

    const togglePlay = () => {
      if (video.paused || video.ended) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    if (playOverlay) playOverlay.addEventListener("click", togglePlay);
    if (toggleBtn) toggleBtn.addEventListener("click", togglePlay);
    video.addEventListener("click", togglePlay);

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        syncUI();
      });
    }

    if (seekBar) {
      video.addEventListener("timeupdate", () => {
        if (video.duration) {
          seekBar.value = String((video.currentTime / video.duration) * 100);
        }
      });
      seekBar.addEventListener("input", () => {
        if (video.duration) {
          video.currentTime = (Number(seekBar.value) / 100) * video.duration;
        }
      });
    }

    video.addEventListener("play", syncUI);
    video.addEventListener("pause", syncUI);
    video.addEventListener("ended", syncUI);
    syncUI();
  }

  /* ---------- Sticky Bottom Bar ---------- */
  const stickyBar = document.getElementById("stickyBar");
  const shopSection = document.getElementById("shop");
  const footerSection = document.getElementById("footer");

  if (stickyBar && shopSection && "IntersectionObserver" in window) {
    let pastShop = false;
    let atFooter = false;

    const renderSticky = () => {
      const show = pastShop && !atFooter;
      stickyBar.classList.toggle("is-visible", show);
      stickyBar.setAttribute("aria-hidden", show ? "false" : "true");
    };

    const shopObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        pastShop = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
        renderSticky();
      });
    }, { threshold: 0 });
    shopObserver.observe(shopSection);

    if (footerSection) {
      const footerObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          atFooter = entry.isIntersecting;
          renderSticky();
        });
      }, { threshold: 0.05 });
      footerObserver.observe(footerSection);
    }
  }

  /* ---------- Restock Notify Modal ---------- */
  const notifyDialog = document.getElementById("notifyDialog");
  const notifyClose = document.getElementById("notifyClose");
  const notifyForm = document.getElementById("notifyForm");
  const notifyInput = document.getElementById("notifyContact");
  const notifyError = document.getElementById("notifyError");
  const notifySuccess = document.getElementById("notifySuccess");
  const notifyTriggers = document.querySelectorAll("[data-open-notify]");

  const STORAGE_KEY = "hop_khubsurat_restock_contact";

  const openNotify = () => {
    if (!notifyDialog) return;
    if (notifyError) notifyError.textContent = "";
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && notifySuccess && notifyForm) {
      notifyForm.hidden = true;
      notifySuccess.hidden = false;
      notifySuccess.querySelector("[data-saved-contact]").textContent = saved;
    } else if (notifyForm && notifySuccess) {
      notifyForm.hidden = false;
      notifySuccess.hidden = true;
    }
    if (typeof notifyDialog.showModal === "function") {
      notifyDialog.showModal();
    } else {
      notifyDialog.setAttribute("open", "");
    }
    window.setTimeout(() => {
      if (notifyInput && !notifyForm.hidden) notifyInput.focus();
    }, 60);
  };

  const closeNotify = () => {
    if (!notifyDialog) return;
    if (typeof notifyDialog.close === "function") {
      notifyDialog.close();
    } else {
      notifyDialog.removeAttribute("open");
    }
  };

  notifyTriggers.forEach((btn) => btn.addEventListener("click", openNotify));
  if (notifyClose) notifyClose.addEventListener("click", closeNotify);

  if (notifyDialog) {
    notifyDialog.addEventListener("click", (e) => {
      if (e.target === notifyDialog) closeNotify();
    });
  }

  const resetBtn = document.getElementById("notifyReset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      if (notifyForm && notifySuccess) {
        notifyForm.hidden = false;
        notifySuccess.hidden = true;
        if (notifyInput) {
          notifyInput.value = "";
          notifyInput.focus();
        }
      }
    });
  }

  if (notifyForm) {
    notifyForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (notifyInput ? notifyInput.value : "").trim();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      const isPhone = /^\+?[\d\s\-()]{10,15}$/.test(val);
      const isHandle = /^@[a-zA-Z0-9._]{2,30}$/.test(val);

      if (!val || (!isEmail && !isPhone && !isHandle)) {
        if (notifyError) {
          notifyError.textContent = "Please enter a valid email, WhatsApp number, or @Instagram handle.";
        }
        return;
      }

      if (notifyError) notifyError.textContent = "";
      localStorage.setItem(STORAGE_KEY, val);
      notifyForm.hidden = true;
      notifySuccess.hidden = false;
      notifySuccess.querySelector("[data-saved-contact]").textContent = val;
    });
  }
})();
