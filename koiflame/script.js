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

  /* ============================================================
     Coming soon trailer (Azhurel): click-to-play lightbox.
     The "Play trailer" link points at the MP4, which is the no-JS path.
     With JS and <dialog> support, the click opens the dialog and starts
     playback on that same click (with sound; the visitor asked for it).
     Close with the Close button, Escape, or a click on the backdrop.
     Playback pauses and focus returns to the "Play trailer" link.
     ============================================================ */
  (function () {
    var launches = Array.prototype.slice.call(document.querySelectorAll("a.trailer-launch[data-trailer-dialog]"));
    if (!launches.length || typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

    launches.forEach(function (launch) {
      var dialog = document.getElementById(launch.getAttribute("data-trailer-dialog"));
      if (!dialog) return;
      var video = dialog.querySelector("video");
      var closeBtn = dialog.querySelector(".trailer-close");

      launch.addEventListener("click", function (e) {
        // Let modified clicks (new tab, download, etc.) open the video file normally.
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        dialog.showModal();
        if (video) {
          var p = video.play();
          if (p && p.catch) p.catch(function () { /* blocked: the controls are there */ });
        }
        if (closeBtn) closeBtn.focus();
      });

      if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });

      // Backdrop click: the dialog element itself only receives clicks outside its content.
      dialog.addEventListener("click", function (e) {
        if (e.target === dialog) dialog.close();
      });

      dialog.addEventListener("close", function () {
        if (video) {
          video.pause();
          try { video.currentTime = 0; } catch (err) {}
        }
        launch.focus();
      });
    });
  })();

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

/* ============================================================
   MailerLite loader (shared by the "Notify me" panels and the
   "Get updates" signup). The universal script is injected only when
   a form is about to be shown, never on page load.
   ============================================================ */
(function () {
  var ML_ACCOUNT = "2845921";
  var ML_SRC = "https://assets.mailerlite.com/js/universal.js";
  var LOAD_TIMEOUT_MS = 12000;
  var mlState = "idle"; // idle | loading | loaded | failed
  var mlWaiters = [];

  function loadMailerLite() {
    if (mlState === "loaded") return Promise.resolve();
    if (mlState === "failed") return Promise.reject(new Error("MailerLite failed"));
    return new Promise(function (resolve, reject) {
      mlWaiters.push({ resolve: resolve, reject: reject });
      if (mlState === "loading") return;
      mlState = "loading";
      // Official MailerLite universal snippet (queues ml() calls until the script loads).
      (function (w, d, e, u, f, l, n) {
        w[f] = w[f] || function () { (w[f].q = w[f].q || []).push(arguments); };
        l = d.createElement(e); l.async = 1; l.src = u;
        n = d.getElementsByTagName(e)[0]; n.parentNode.insertBefore(l, n);
      })(window, document, "script", ML_SRC, "ml");
      window.ml("account", ML_ACCOUNT);
      var s = document.querySelector('script[src="' + ML_SRC + '"]');
      var timer = window.setTimeout(function () { finish(false); }, LOAD_TIMEOUT_MS);
      function finish(ok) {
        if (mlState !== "loading") return;
        window.clearTimeout(timer);
        mlState = ok ? "loaded" : "failed";
        var list = mlWaiters; mlWaiters = [];
        list.forEach(function (w) { ok ? w.resolve() : w.reject(new Error("MailerLite failed")); });
      }
      if (s) {
        s.addEventListener("load", function () { finish(true); });
        s.addEventListener("error", function () { finish(false); });
      } else {
        finish(false);
      }
    });
  }

  function formReady(panel) {
    return !!panel.querySelector(".ml-embedded form, .ml-embedded input[type=email]");
  }

  function waitForForm(panel, ms) {
    if (formReady(panel)) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var done = false;
      var mo = null;
      var timer = window.setTimeout(function () { stop(formReady(panel)); }, ms);
      function stop(ok) {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        if (mo) mo.disconnect();
        resolve(ok);
      }
      if ("MutationObserver" in window) {
        mo = new MutationObserver(function () { if (formReady(panel)) stop(true); });
        mo.observe(panel, { childList: true, subtree: true });
      }
    });
  }

  window.kfMailerLite = {
    load: loadMailerLite,
    waitForForm: waitForForm,
    // Resolves true once a MailerLite form has rendered inside root, false if it failed.
    ensureForm: function (root) {
      return loadMailerLite()
        .then(function () { return waitForForm(root, LOAD_TIMEOUT_MS); })
        .then(function (ok) { if (ok) styleButtons(root); return ok; })
        .catch(function () { return false; });
    }
  };

  // MailerLite injects a <style> after ours with an ID-level selector
  // (#mlb2-… .ml-form-embedSubmit button { background-color:#000 !important }),
  // so set the site button colors inline with !important, which wins over it.
  function styleButtons(root) {
    var easy = document.documentElement.getAttribute("data-easy") === "1";
    root.querySelectorAll(".ml-embedded .ml-form-embedSubmit button.primary").forEach(function (btn) {
      if (easy) {
        btn.style.setProperty("background", "#14354A", "important");
        btn.style.setProperty("color", "#ffffff", "important");
        btn.style.setProperty("border", "2px solid #14354A", "important");
      } else {
        btn.style.setProperty("background", "linear-gradient(100deg, #E0B056 0%, #FF8A3D 45%, #FF6A2A 100%)", "important");
        btn.style.setProperty("color", "#1A0E08", "important");
        btn.style.setProperty("border", "none", "important");
      }
      btn.style.setProperty("border-radius", "999px", "important");
    });
  }
  window.addEventListener("kf-easy-change", function () {
    document.querySelectorAll(".ml-embedded").forEach(function (m) { styleButtons(m.parentNode || m); });
  });
})();

/* ============================================================
   "Notify me" on the Coming soon cards (Azhurel, Apron Pocket).
   Each button is a real link to that game's hosted MailerLite share page
   (target=_blank), which is the no-JS / failure fallback.
   With JS: the click expands an inline panel in the card that holds that
   game's MailerLite embedded form. The MailerLite universal script (shared
   loader above) is only loaded on the first click.
   ============================================================ */
(function () {
  var triggers = Array.prototype.slice.call(document.querySelectorAll("a.soon-notify[aria-controls]"));
  if (!triggers.length) return;

  function setState(panel, state) {
    panel.setAttribute("data-state", state); // loading | ready | failed
  }

  function focusEmail(panel) {
    var input = panel.querySelector(".ml-embedded input[type=email]");
    if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } return true; }
    return false;
  }

  function open(trigger, panel) {
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    trigger.classList.add("is-open");
    if (panel.getAttribute("data-state") === "ready" && formReady(panel)) {
      focusEmail(panel);
      return;
    }
    setState(panel, "loading");
    window.kfMailerLite.ensureForm(panel)
      .then(function (ok) {
        if (ok) {
          setState(panel, "ready");
        } else {
          setState(panel, "failed");
        }
      })
      .catch(function () { setState(panel, "failed"); });
  }

  function close(trigger, panel, returnFocus) {
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.classList.remove("is-open");
    if (returnFocus) trigger.focus();
  }

  triggers.forEach(function (trigger) {
    var panel = document.getElementById(trigger.getAttribute("aria-controls"));
    if (!panel) return;
    trigger.setAttribute("aria-expanded", "false");

    trigger.addEventListener("click", function (e) {
      // Let modified clicks (new tab, download, etc.) use the share link normally.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (panel.hidden) open(trigger, panel); else close(trigger, panel, false);
    });

    var closeBtn = panel.querySelector(".soon-notify-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { close(trigger, panel, true); });

    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(trigger, panel, true); }
    });
    trigger.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) close(trigger, panel, true);
    });
  });
})();

/* ============================================================
   "Get updates" signup on the home page (MailerLite form aGXyno).
   Until the embedded form is ready, a tidy placeholder button links to the
   hosted MailerLite share page (also the no-JS fallback). MailerLite loads
   when the section comes within ~600px of the viewport, or right away if
   the placeholder button is clicked. If it fails, the button becomes the
   share-page link again and a short note explains why.
   ============================================================ */
(function () {
  var slot = document.getElementById("updates-signup");
  if (!slot || !window.kfMailerLite) return;
  var open = slot.querySelector(".updates-signup-open");
  var started = false;

  function setState(s) { slot.setAttribute("data-state", s); }

  function start() {
    if (started) return;
    started = true;
    setState("loading");
    window.kfMailerLite.ensureForm(slot).then(function (ok) {
      setState(ok ? "ready" : "failed");
    });
  }

  if (open) {
    open.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (slot.getAttribute("data-state") === "failed") return; // follow the share link
      e.preventDefault();
      start();
    });
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { io.disconnect(); start(); }
      });
    }, { rootMargin: "600px 0px" });
    io.observe(slot);
  } else {
    start();
  }
})();
