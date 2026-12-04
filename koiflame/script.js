/* ============================================================
   Easy read mode. The saved choice is applied before first paint by the
   inline script in <head>; this wires up the toggle buttons.
   ============================================================ */
(function () {
  var KEY = "kf-easy-read";
  var root = document.documentElement;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-easy-toggle]"));
  if (!buttons.length) return;

  function isOn() { return root.getAttribute("data-easy") === "1"; }
  function setMeta(on) {
    var cs = document.querySelector('meta[name="color-scheme"]');
    var tc = document.querySelector('meta[name="theme-color"]');
    if (cs) cs.setAttribute("content", on ? "light" : "dark");
    if (tc) tc.setAttribute("content", on ? "#FBF8F2" : "#0B090C");
  }
  function sync() {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", isOn() ? "true" : "false"); });
  }
  function set(on) {
    if (on) root.setAttribute("data-easy", "1"); else root.removeAttribute("data-easy");
    try { window.localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) { /* storage blocked: still works for this page */ }
    setMeta(on);
    sync();
    window.dispatchEvent(new CustomEvent("kf-easy-change", { detail: { on: on } }));
    // Turning it off: reload so the fire (WebGL) starts cleanly.
    if (!on) window.location.reload();
  }
  sync();
  buttons.forEach(function (b) {
    b.addEventListener("click", function () { set(!isOn()); });
  });
})();

/* ============================================================
   KoiFlame site config — edit these when you're ready
   ============================================================ */

// FORM_ACTION: paste your Formspree, Buttondown, or Mailchimp
// form endpoint here (for example "https://formspree.io/f/xxxxxxxx").
// Leave it as an empty string until the form is hooked up.
// While empty, submitting shows "Signups open soon" and sends no data.
const FORM_ACTION = "";

// NOTE_FORM_ACTION: the "Leave us a note" form on the Contact section.
// Uses FormSubmit (https://formsubmit.co) with no account. The AJAX URL is
// used when JavaScript is available; NOTE_FORM_FALLBACK is the plain POST
// action on the form itself if JS fails.
// On the first real submission, FormSubmit emails hello@koiflame.com a
// one-time activation link. Michael must click it (it forwards to Yahoo)
// or notes will not be delivered.
// To switch to Formspree later, set both constants to the Formspree endpoint.
const NOTE_FORM_ACTION = "https://formsubmit.co/ajax/hello@koiflame.com";
const NOTE_FORM_FALLBACK = "https://formsubmit.co/hello@koiflame.com";

// GOATCOUNTER_CODE: your GoatCounter site code (for example "koiflame").
// Leave it as an empty string until you create a free account at goatcounter.com.
// While empty, no analytics script loads and nothing is sent.
// After you set it, visit https://YOUR-CODE.goatcounter.com to see private stats.
// Visitors never see a count on the page.
const GOATCOUNTER_CODE = "";

(function loadGoatCounter() {
  const code = (typeof GOATCOUNTER_CODE === "string") ? GOATCOUNTER_CODE.trim() : "";
  if (!code) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.dataset.goatcounter = "https://" + encodeURIComponent(code) + ".goatcounter.com/count";
  document.head.appendChild(script);
})();

/* ============================================================ */

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile nav
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      });
    });
  }

  // Scroll reveal
  const reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  }

  // Placeholder social links: don't jump to "#"
  document.querySelectorAll('a[data-placeholder][href="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
    });
  });

  // Signup form
  const form = document.getElementById("signup-form");
  const status = document.getElementById("signup-status");
  if (form && status) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const email = (form.elements.email && form.elements.email.value || "").trim();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        status.hidden = false;
        status.textContent = "Please enter a valid email address.";
        return;
      }

      if (!FORM_ACTION) {
        status.hidden = false;
        status.textContent = "Signups open soon.";
        return;
      }

      status.hidden = false;
      status.textContent = "Sending…";
      const body = new FormData(form);
      try {
        const response = await fetch(FORM_ACTION, {
          method: "POST",
          body,
          headers: { Accept: "application/json" },
        });
        if (response.ok) {
          form.reset();
          status.textContent = "Thanks — you're on the list.";
        } else {
          status.textContent = "Something went wrong. Please try again in a moment.";
        }
      } catch (err) {
        status.textContent = "Something went wrong. Please try again in a moment.";
      }
    });
  }

  // "Leave us a note" contact form (FormSubmit; see NOTE_FORM_ACTION)
  const noteForm = document.getElementById("note-form");
  const noteStatus = document.getElementById("note-status");
  const noteSubmit = document.getElementById("note-submit");
  if (noteForm) {
    const next = noteForm.querySelector('[name="_next"]');
    if (next && window.location && window.location.href) {
      next.value = window.location.href.replace(/#.*$/, "") + "#contact-thanks";
    }
    if (NOTE_FORM_FALLBACK) {
      noteForm.setAttribute("action", NOTE_FORM_FALLBACK);
    }
    if (noteStatus) {
      noteForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const honey = noteForm.querySelector('[name="_honey"]');
        const email = (noteForm.elements.email && noteForm.elements.email.value || "").trim();
        const message = (noteForm.elements.message && noteForm.elements.message.value || "").trim();

        function show(text, kind) {
          noteStatus.hidden = false;
          noteStatus.textContent = text;
          noteStatus.classList.remove("is-success", "is-error");
          if (kind) noteStatus.classList.add(kind);
        }

        if (honey && honey.value.trim()) {
          show("Thanks — your note is on its way.", "is-success");
          noteForm.reset();
          return;
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          show("Please enter a valid email so we can reply.", "is-error");
          const el = noteForm.elements.email;
          if (el && el.focus) el.focus();
          return;
        }
        if (!message) {
          show("Please write a short note before sending.", "is-error");
          const el = noteForm.elements.message;
          if (el && el.focus) el.focus();
          return;
        }
        if (!NOTE_FORM_ACTION) {
          noteForm.submit();
          return;
        }

        show("Sending…", "");
        if (noteSubmit) noteSubmit.disabled = true;
        try {
          const response = await fetch(NOTE_FORM_ACTION, {
            method: "POST",
            body: new FormData(noteForm),
            headers: { Accept: "application/json" },
          });
          let data = null;
          try { data = await response.json(); } catch (err) { data = null; }
          const ok = response.ok && (!data || data.success === true || data.success === "true");
          if (ok) {
            noteForm.reset();
            show("Thanks — your note is on its way.", "is-success");
          } else {
            show("Something went wrong. You can also email hello@koiflame.com.", "is-error");
          }
        } catch (err) {
          show("Something went wrong. You can also email hello@koiflame.com.", "is-error");
        } finally {
          if (noteSubmit) noteSubmit.disabled = false;
        }
      });
    }
  }

  // Coming soon trailers: muted autoplay loop only when a <video> is present,
  // Easy read is off, and the visitor has not requested reduced motion.
  function soonShouldPlay() {
    var easy = document.documentElement.getAttribute("data-easy") === "1";
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return !easy && !reduce;
  }
  function syncSoonVideos() {
    var play = soonShouldPlay();
    document.querySelectorAll(".soon-media").forEach(function (media) {
      var video = media.querySelector("video.soon-video");
      if (!video) return;
      media.classList.add("has-video");
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      if (play) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
        try { video.currentTime = 0; } catch (e) {}
      }
    });
  }
  syncSoonVideos();
  window.addEventListener("kf-easy-change", syncSoonVideos);
  var soonMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (soonMotion.addEventListener) soonMotion.addEventListener("change", syncSoonVideos);
  else if (soonMotion.addListener) soonMotion.addListener(syncSoonVideos);

  // Gentle ember float (skipped when the user prefers reduced motion)
  const canvas = document.getElementById("embers");
  if (!canvas || reduceMotion || document.documentElement.getAttribute("data-easy") === "1") return;
  window.addEventListener("kf-easy-change", (e) => {
    if (e.detail && e.detail.on) { window.cancelAnimationFrame(raf); raf = 0; canvas.remove(); }
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let raf = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(partial) {
    const count = partial ? 1 : 18;
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * width,
        y: partial ? height + 8 : Math.random() * height,
        r: 0.6 + Math.random() * 1.6,
        vy: 0.18 + Math.random() * 0.38,
        vx: (Math.random() - 0.5) * 0.16,
        life: 0.35 + Math.random() * 0.65,
        age: partial ? 0 : Math.random(),
        hue: Math.random() < 0.3 ? "gold" : "flame",
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p) => {
      p.y -= p.vy;
      p.x += p.vx + Math.sin((p.age + p.y) * 0.02) * 0.12;
      p.age += 0.004;
      const fade = Math.max(0, 1 - p.age / p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle =
        p.hue === "gold"
          ? "rgba(224, 176, 86," + (0.45 * fade) + ")"
          : "rgba(255, 106, 42," + (0.5 * fade) + ")";
      ctx.fill();
    });
    particles = particles.filter((p) => p.age < p.life && p.y + p.r > -10);
    if (particles.length < 18 && Math.random() < 0.35) spawn(true);
    raf = window.requestAnimationFrame(tick);
  }

  resize();
  spawn(false);
  tick();
  window.addEventListener("resize", () => {
    resize();
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.cancelAnimationFrame(raf);
    } else if (canvas.isConnected) {
      raf = window.requestAnimationFrame(tick);
    }
  });
})();
