document.addEventListener("DOMContentLoaded", () => {
  // 1. Ambil nama tamu dari parameter URL (?to=Nama+Tamu)
  const params = new URLSearchParams(window.location.search);
  const guestParam = params.get("to");
  if (guestParam) {
    const guestNameEl = document.getElementById("guestName");
    const senderNameEl = document.getElementById("senderName");
    if (guestNameEl) guestNameEl.textContent = guestParam;
    if (senderNameEl) senderNameEl.value = guestParam;
  }

  // 2. Musik Latar & Tombol Audio
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioIcon = document.getElementById("audioIcon");
  let isPlaying = false;

  function fadeInAudio(audio, targetVolume = 0.45) {
    if (!audio) return;
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        isPlaying = true;
        if (audioToggle) audioToggle.classList.remove("hidden");
        if (audioIcon) audioIcon.textContent = "🔊";
        const step = setInterval(() => {
          if (audio.volume < targetVolume - 0.05) {
            audio.volume = Math.min(targetVolume, audio.volume + 0.05);
          } else {
            audio.volume = targetVolume;
            clearInterval(step);
          }
        }, 120);
      })
      .catch(() => {
        if (audioToggle) audioToggle.classList.remove("hidden");
        if (audioIcon) audioIcon.textContent = "🔇";
      });
  }

  if (audioToggle && bgMusic) {
    audioToggle.addEventListener("click", () => {
      if (isPlaying) {
        bgMusic.pause();
        if (audioIcon) audioIcon.textContent = "🔇";
      } else {
        bgMusic.play().catch(() => {});
        if (audioIcon) audioIcon.textContent = "🔊";
      }
      isPlaying = !isPlaying;
    });
  }

  // 3. Replayable In/Out Animation untuk Semua Section (Kecuali Video Intro #cinematicStage)
  const replaySections = Array.from(document.querySelectorAll(".replay-section"));
  const visitedOnce = new WeakSet();

  function triggerSectionReplay(section, rectTop) {
    section.classList.remove("is-exiting");
    section.classList.add("in-focus");

    // Restart CSS animation pada .time-box & .reveal bila masuk kembali
    const boxes = section.querySelectorAll(".time-box");
    boxes.forEach((box) => {
      box.style.animation = "none";
      void box.offsetWidth;
      box.style.animation = "";
    });

    const reveals = section.querySelectorAll(".reveal");
    reveals.forEach((el) => {
      el.classList.remove("visible");
      void el.offsetWidth;
      el.classList.add("visible");
    });

    if (typeof rectTop === "number") {
      section.dataset.lastTop = String(rectTop);
    }
    visitedOnce.add(section);
  }

  if (replaySections.length > 0 && "IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const sec = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.16) {
            triggerSectionReplay(sec, entry.boundingClientRect.top);
          } else if (!entry.isIntersecting && visitedOnce.has(sec)) {
            sec.classList.remove("in-focus");
            sec.classList.add("is-exiting");
            sec.querySelectorAll(".reveal").forEach((el) => el.classList.remove("visible"));
          }
        });
      },
      {
        threshold: [0, 0.16, 0.35],
        rootMargin: "-6% 0px -6% 0px",
      }
    );

    replaySections.forEach((sec) => sectionObserver.observe(sec));
  } else {
    replaySections.forEach((sec) => triggerSectionReplay(sec, 0));
  }

  // 4. Partikel Kelopak Ambient (Maksimal 12 elemen)
  const ambientPetalLayer = document.getElementById("petalLayer");
  if (ambientPetalLayer) {
    for (let i = 0; i < 12; i++) {
      const petal = document.createElement("span");
      petal.className = "petal";
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.animationDuration = `${8 + Math.random() * 7}s`;
      petal.style.animationDelay = `${Math.random() * 6}s`;
      petal.style.setProperty("--swing", `${-35 + Math.random() * 70}px`);
      petal.style.setProperty("--rotate", `${180 + Math.random() * 240}deg`);
      ambientPetalLayer.appendChild(petal);
    }
  }

  // 5. Hitung Mundur (08 Januari 2027 16:00 WITA)
  const countdownEl = document.getElementById("countdown");
  if (countdownEl && countdownEl.dataset.target) {
    const targetDate = new Date(countdownEl.dataset.target).getTime();

    function updateCountdown() {
      const now = Date.now();
      const diff = Math.max(0, targetDate - now);

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      const dEl = document.getElementById("days");
      const hEl = document.getElementById("hours");
      const mEl = document.getElementById("minutes");
      const sEl = document.getElementById("seconds");

      if (dEl) dEl.textContent = String(days).padStart(2, "0");
      if (hEl) hEl.textContent = String(hours).padStart(2, "0");
      if (mEl) mEl.textContent = String(minutes).padStart(2, "0");
      if (sEl) sEl.textContent = String(seconds).padStart(2, "0");
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  // 6. Form Ucapan & RSVP + Rekap Otomatis Jumlah Tamu
  const GAS_ENDPOINT = "TEMPEL_WEB_APP_URL_DI_SINI";
  const rsvpForm = document.getElementById("rsvpForm");
  const wishesList = document.getElementById("wishesList");
  const formStatus = document.getElementById("formStatus");

  const localSummary = { hadir: 0, ragu: 0, tidakHadir: 0, totalRespon: 0 };

  function updateSummaryUI(summaryObj) {
    const hadirEl = document.getElementById("countHadir");
    const raguEl = document.getElementById("countRagu");
    const tidakHadirEl = document.getElementById("countTidakHadir");
    const totalEl = document.getElementById("countTotal");

    if (hadirEl) hadirEl.textContent = summaryObj.hadir ?? 0;
    if (raguEl) raguEl.textContent = summaryObj.ragu ?? 0;
    if (tidakHadirEl) tidakHadirEl.textContent = summaryObj.tidakHadir ?? 0;
    if (totalEl) totalEl.textContent = summaryObj.totalRespon ?? 0;
  }

  function applyAttendanceToLocalSummary(attendance) {
    const val = String(attendance || "").toLowerCase();
    if (val === "hadir") localSummary.hadir += 1;
    else if (val === "ragu") localSummary.ragu += 1;
    else if (val === "tidak hadir") localSummary.tidakHadir += 1;
    localSummary.totalRespon = localSummary.hadir + localSummary.ragu + localSummary.tidakHadir;
    updateSummaryUI(localSummary);
  }

  function renderWishItem({ name, attendance, message }, prepend = true) {
    if (!wishesList) return;
    const item = document.createElement("div");
    item.className = "wish-item";
    item.innerHTML = `
      <div class="wish-header">
        <strong>${escapeHTML(name)}</strong>
        <span class="badge">${escapeHTML(attendance)}</span>
      </div>
      <p>${escapeHTML(message)}</p>
    `;
    if (prepend) wishesList.prepend(item);
    else wishesList.appendChild(item);
  }

  async function loadWishesFromSheet() {
    if (!GAS_ENDPOINT || GAS_ENDPOINT.includes("TEMPEL_")) return;
    try {
      const res = await fetch(GAS_ENDPOINT);
      const result = await res.json();

      if (result.status === "ok" && result.summary) {
        localSummary.hadir = result.summary.hadir || 0;
        localSummary.ragu = result.summary.ragu || 0;
        localSummary.tidakHadir = result.summary.tidakHadir || 0;
        localSummary.totalRespon = result.summary.totalRespon || 0;
        updateSummaryUI(localSummary);
      }

      if (result.status === "ok" && Array.isArray(result.data) && result.data.length > 0 && wishesList) {
        wishesList.innerHTML = "";
        result.data.forEach((entry) => renderWishItem(entry, false));
      }
    } catch (err) {
      console.error("Gagal memuat ucapan:", err);
    }
  }

  loadWishesFromSheet();

  if (rsvpForm) {
    rsvpForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("senderName")?.value.trim() || "";
      const attendance = document.getElementById("attendance")?.value || "";
      const message = document.getElementById("wishMessage")?.value.trim() || "";
      if (!name || !attendance || !message) return;

      const payload = { name, attendance, message, timestamp: new Date().toISOString() };
      renderWishItem(payload, true);
      applyAttendanceToLocalSummary(attendance);

      if (GAS_ENDPOINT && !GAS_ENDPOINT.includes("TEMPEL_")) {
        if (formStatus) formStatus.textContent = "Menyimpan ucapan ke spreadsheet...";
        try {
          await fetch(GAS_ENDPOINT, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload),
          });
          if (formStatus) formStatus.textContent = "Suksma! Ucapan dan konfirmasi Anda telah tercatat.";
        } catch (err) {
          console.error(err);
          if (formStatus) formStatus.textContent = "Ucapan tampil di layar, namun gagal mengirim ke server.";
        }
      } else if (formStatus) {
        formStatus.textContent = "Suksma! Ucapan & rekap hadir diperbarui di layar.";
      }

      rsvpForm.reset();
    });
  }

  // 7. Tombol Salin Nomor Rekening Amplop Digital
  document.querySelectorAll(".btn-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.dataset.copyTarget;
      const textToCopy = document.getElementById(targetId)?.textContent.trim() || "";
      if (!textToCopy) return;

      const originalText = btn.textContent;
      try {
        await navigator.clipboard.writeText(textToCopy);
      } catch (_) {
        const tempInput = document.createElement("input");
        tempInput.value = textToCopy;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }

      btn.textContent = "Tersalin ✓";
      setTimeout(() => {
        btn.textContent = originalText;
      }, 2000);
    });
  });

  // 8. Galeri Our Moments (30 Foto)
  const TOTAL_MOMENTS = 30;
  const MOMENTS_INTERVAL_MS = 3500;
  const momentsList = Array.from({ length: TOTAL_MOMENTS }, (_, idx) => ({
    src: `assets/moments/foto-${idx + 1}.jpg`,
    caption: `Momen Bahagia Yongki & Mega #${idx + 1}`,
  }));

  const momentsViewer = document.getElementById("momentsViewer");
  const momentsMainImg = document.getElementById("momentsMainImg");
  const momentsCounter = document.getElementById("momentsCounter");
  const momentsThumbsStrip = document.getElementById("momentsThumbsStrip");
  const momentsPrevBtn = document.getElementById("momentsPrevBtn");
  const momentsNextBtn = document.getElementById("momentsNextBtn");
  const momentsExpandBtn = document.getElementById("momentsExpandBtn");
  const momentsToggleStripBtn = document.getElementById("momentsToggleStripBtn");
  const momentsToggleStripIcon = document.getElementById("momentsToggleStripIcon");

  const lightbox = document.getElementById("lightbox");
  const lbImage = document.getElementById("lbImage");
  const lbCaption = document.getElementById("lbCaption");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");

  let currentPhotoIndex = 0;
  let momentsAutoTimer = null;
  let fadeSwapTimeout = null;
  let isStripDragged = false;
  const thumbButtons = [];

  if (momentsThumbsStrip && momentsList.length > 0) {
    momentsList.forEach((photo, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = idx === 0 ? "moment-thumb active" : "moment-thumb";
      btn.setAttribute("aria-label", `Lihat foto ${idx + 1}`);
      btn.innerHTML = `<img src="${photo.src}" alt="${photo.caption}" loading="lazy" />`;
      btn.addEventListener("click", () => {
        if (isStripDragged) return;
        selectMomentPhoto(idx, true);
        startMomentsAutoplay();
      });
      momentsThumbsStrip.appendChild(btn);
      thumbButtons.push(btn);
    });

    let pointerDown = false;
    let startX = 0;
    let initialScrollLeft = 0;

    momentsThumbsStrip.addEventListener("mousedown", (e) => {
      pointerDown = true;
      isStripDragged = false;
      startX = e.pageX - momentsThumbsStrip.offsetLeft;
      initialScrollLeft = momentsThumbsStrip.scrollLeft;
      momentsThumbsStrip.classList.add("is-dragging");
    });

    window.addEventListener("mouseup", () => {
      if (!pointerDown) return;
      pointerDown = false;
      momentsThumbsStrip.classList.remove("is-dragging");
      setTimeout(() => { isStripDragged = false; }, 40);
    });

    momentsThumbsStrip.addEventListener("mousemove", (e) => {
      if (!pointerDown) return;
      const x = e.pageX - momentsThumbsStrip.offsetLeft;
      const walk = (x - startX) * 1.4;
      if (Math.abs(walk) > 5) {
        isStripDragged = true;
        e.preventDefault();
        momentsThumbsStrip.scrollLeft = initialScrollLeft - walk;
      }
    });
  }

  function syncLightboxPhoto(index) {
    if (!momentsList.length || !lbImage) return;
    const item = momentsList[index];
    lbImage.src = item.src;
    lbImage.alt = item.caption;
    if (lbCaption) lbCaption.textContent = item.caption;
  }

  function applyMainPhotoSrc(item) {
    if (!momentsMainImg) return;
    momentsMainImg.src = item.src;
    momentsMainImg.alt = item.caption;
  }

  function selectMomentPhoto(index, useFade = true) {
    if (!momentsList.length) return;
    currentPhotoIndex = (index + momentsList.length) % momentsList.length;
    const item = momentsList[currentPhotoIndex];

    if (momentsCounter) momentsCounter.textContent = `${currentPhotoIndex + 1} / ${momentsList.length}`;

    if (momentsMainImg) {
      if (fadeSwapTimeout) {
        clearTimeout(fadeSwapTimeout);
        fadeSwapTimeout = null;
      }
      if (useFade) {
        momentsMainImg.classList.add("is-fading");
        fadeSwapTimeout = setTimeout(() => {
          applyMainPhotoSrc(item);
          momentsMainImg.classList.remove("is-fading");
        }, 220);
      } else {
        momentsMainImg.classList.remove("is-fading");
        applyMainPhotoSrc(item);
      }
    }

    thumbButtons.forEach((btn, idx) => {
      const isActive = idx === currentPhotoIndex;
      btn.classList.toggle("active", isActive);
      if (isActive && momentsThumbsStrip && !momentsThumbsStrip.classList.contains("is-hidden")) {
        const targetScroll = btn.offsetLeft - momentsThumbsStrip.clientWidth / 2 + btn.clientWidth / 2;
        momentsThumbsStrip.scrollTo({ left: Math.max(0, targetScroll), behavior: "smooth" });
      }
    });

    if (lightbox && lightbox.classList.contains("open")) syncLightboxPhoto(currentPhotoIndex);
  }

  function stopMomentsAutoplay() {
    if (momentsAutoTimer) {
      clearInterval(momentsAutoTimer);
      momentsAutoTimer = null;
    }
  }

  function startMomentsAutoplay() {
    stopMomentsAutoplay();
    if (momentsList.length <= 1) return;
    momentsAutoTimer = setInterval(() => {
      if (lightbox && lightbox.classList.contains("open")) return;
      selectMomentPhoto(currentPhotoIndex + 1, true);
    }, MOMENTS_INTERVAL_MS);
  }

  if (momentsToggleStripBtn && momentsThumbsStrip) {
    momentsToggleStripBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willHide = !momentsThumbsStrip.classList.contains("is-hidden");
      momentsThumbsStrip.classList.toggle("is-hidden", willHide);
      momentsToggleStripBtn.setAttribute("aria-expanded", String(!willHide));
      if (momentsToggleStripIcon) momentsToggleStripIcon.textContent = willHide ? "∧" : "∨";
    });
  }

  if (momentsPrevBtn) {
    momentsPrevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectMomentPhoto(currentPhotoIndex - 1, true);
      startMomentsAutoplay();
    });
  }
  if (momentsNextBtn) {
    momentsNextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectMomentPhoto(currentPhotoIndex + 1, true);
      startMomentsAutoplay();
    });
  }

  if (momentsViewer) {
    momentsViewer.addEventListener("mouseenter", stopMomentsAutoplay);
    momentsViewer.addEventListener("mouseleave", startMomentsAutoplay);
  }

  function openLightbox(index) {
    if (!lightbox) return;
    stopMomentsAutoplay();
    selectMomentPhoto(index, false);
    syncLightboxPhoto(currentPhotoIndex);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("locked");
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("locked");
    startMomentsAutoplay();
  }

  if (momentsMainImg) momentsMainImg.addEventListener("click", () => openLightbox(currentPhotoIndex));
  if (momentsExpandBtn) {
    momentsExpandBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openLightbox(currentPhotoIndex);
    });
  }

  if (lightbox) {
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", () => selectMomentPhoto(currentPhotoIndex - 1, false));
    if (lbNext) lbNext.addEventListener("click", () => selectMomentPhoto(currentPhotoIndex + 1, false));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") selectMomentPhoto(currentPhotoIndex - 1, false);
      if (e.key === "ArrowRight") selectMomentPhoto(currentPhotoIndex + 1, false);
    });

    let touchStartX = 0;
    lightbox.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
    lightbox.addEventListener("touchend", (e) => {
      const deltaX = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(deltaX) > 45) selectMomentPhoto(deltaX > 0 ? currentPhotoIndex - 1 : currentPhotoIndex + 1, false);
    }, { passive: true });
  }

  startMomentsAutoplay();

  // 9. Video Motion Preloader (bali-motion.mp4 diputar utuh tanpa replay observer)
  const preloader = document.getElementById("preloader");
  const coverCardWrap = document.getElementById("coverCardWrap");
  const mainContent = document.getElementById("mainContent");
  const openTriggerBtn = document.getElementById("startAnimationBtn");
  const introVideo = document.getElementById("introVideo");
  const heroOverlayText = document.getElementById("heroOverlayText");
  let isOpening = false;
  let isUnlocked = false;
  let fallbackFinishTimer = null;

  function showEndingText() {
    if (heroOverlayText && !heroOverlayText.classList.contains("show")) {
      heroOverlayText.classList.add("show");
    }
  }

  function spawnOpeningBurst() {
    if (!preloader) return;
    const burstLayer = document.createElement("div");
    burstLayer.className = "petal-layer";
    burstLayer.style.position = "absolute";
    burstLayer.style.zIndex = "5";
    preloader.appendChild(burstLayer);

    for (let i = 0; i < 18; i++) {
      const petal = document.createElement("div");
      petal.className = "petal";
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.animationDuration = `${4.5 + Math.random() * 3.5}s`;
      petal.style.animationDelay = `${Math.random() * 3.2}s`;
      petal.style.setProperty("--swing", `${-45 + Math.random() * 90}px`);
      petal.style.setProperty("--rotate", `${180 + Math.random() * 360}deg`);
      burstLayer.appendChild(petal);
    }

    setTimeout(() => burstLayer.remove(), 8500);
  }

  function finishOpenInvitation() {
    if (isUnlocked) return;
    isUnlocked = true;
    if (fallbackFinishTimer) {
      clearTimeout(fallbackFinishTimer);
      fallbackFinishTimer = null;
    }

    showEndingText();
    if (preloader) preloader.classList.add("completed");
    if (mainContent) {
      mainContent.classList.remove("main-hidden");
      mainContent.classList.add("main-visible");
    }
    document.body.classList.remove("locked");

    const firstSection = document.getElementById("verseSection");
    if (firstSection) triggerSectionReplay(firstSection, 0);
  }

  if (introVideo) {
    introVideo.addEventListener("timeupdate", () => {
      if (!isOpening) return;
      if (
        Number.isFinite(introVideo.duration) &&
        introVideo.duration > 0 &&
        introVideo.currentTime >= introVideo.duration - 2.5
      ) {
        showEndingText();
      }
    });

    introVideo.addEventListener("ended", () => {
      introVideo.pause();
      finishOpenInvitation();
    });
  }

  if (openTriggerBtn) {
    openTriggerBtn.addEventListener("click", () => {
      if (isOpening) return;
      isOpening = true;

      fadeInAudio(bgMusic);

      if (coverCardWrap) coverCardWrap.classList.add("hide-card");
      if (preloader) preloader.classList.add("is-playing");
      spawnOpeningBurst();

      if (introVideo) {
        introVideo.currentTime = 0;
        introVideo.play().catch(() => finishOpenInvitation());
      }

      const durationSec =
        introVideo && Number.isFinite(introVideo.duration) && introVideo.duration > 0
          ? introVideo.duration
          : 20;
      fallbackFinishTimer = setTimeout(finishOpenInvitation, Math.ceil(durationSec * 1000) + 1000);
    });
  }

  // 10. Slideshow Salam Pembuka
  const introSlides = Array.from(document.querySelectorAll(".intro-slide"));
  const introDots = Array.from(document.querySelectorAll(".intro-dot"));
  if (introSlides.length > 0) {
    let currentSlideIdx = 0;
    let slideTimer = null;

    function goToIntroSlide(nextIdx) {
      currentSlideIdx = (nextIdx + introSlides.length) % introSlides.length;
      introSlides.forEach((img, idx) => img.classList.toggle("active", idx === currentSlideIdx));
      introDots.forEach((dot, idx) => dot.classList.toggle("active", idx === currentSlideIdx));
    }

    function startIntroSlideshow() {
      if (slideTimer) clearInterval(slideTimer);
      slideTimer = setInterval(() => goToIntroSlide(currentSlideIdx + 1), 3500);
    }

    introDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const targetIdx = Number(dot.dataset.slide);
        if (!Number.isNaN(targetIdx)) {
          goToIntroSlide(targetIdx);
          startIntroSlideshow();
        }
      });
    });

    startIntroSlideshow();
  }

  // 11. Slideshow Penutup (Terima Kasih)
  const thanksSlides = Array.from(document.querySelectorAll(".thanks-slide"));
  if (thanksSlides.length > 1) {
    let thanksIdx = 0;
    setInterval(() => {
      thanksIdx = (thanksIdx + 1) % thanksSlides.length;
      thanksSlides.forEach((img, idx) => img.classList.toggle("active", idx === thanksIdx));
    }, 3500);
  }

  function escapeHTML(str) {
    return String(str ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[m]));
  }

  // 12. Sinkronisasi Selang-Seling Section & Loop Halus Video Background Tetap
  const panelSections = Array.from(document.querySelectorAll("#mainContent > section, #mainContent > footer"));
  panelSections.forEach((sec, index) => {
    const isEvenSection = (index + 1) % 2 === 0;
    sec.classList.toggle("is-even", isEvenSection);
    sec.classList.toggle("is-odd", !isEvenSection);
  });

  const panelBgVideo = document.getElementById("panelBgVideo");
  if (panelBgVideo) {
    panelBgVideo.muted = true;
    panelBgVideo.loop = true;
    panelBgVideo.play().catch(() => {});

    let loopFadeTimer = null;
    panelBgVideo.addEventListener("timeupdate", () => {
      if (!panelBgVideo.duration || Number.isNaN(panelBgVideo.duration)) return;
      const remaining = panelBgVideo.duration - panelBgVideo.currentTime;
      if (remaining > 0 && remaining <= 0.25 && !panelBgVideo.classList.contains("is-loop-fading")) {
        panelBgVideo.classList.add("is-loop-fading");
        clearTimeout(loopFadeTimer);
        loopFadeTimer = setTimeout(() => panelBgVideo.classList.remove("is-loop-fading"), 420);
      }
    });
  }
});