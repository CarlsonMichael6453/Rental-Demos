/* ============================================================
   KoiFlame site config — edit these when you're ready
   ============================================================ */

// FORM_ACTION: paste your Formspree, Buttondown, or Mailchimp
// form endpoint here (for example "https://formspree.io/f/xxxxxxxx").
// Leave it as an empty string until the form is hooked up.
// While empty, submitting shows "Signups open soon" and sends no data.
const FORM_ACTION = "";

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

  // Gentle ember float (skipped when the user prefers reduced motion)
  const canvas = document.getElementById("embers");
  if (!canvas || reduceMotion) return;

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
    } else {
      raf = window.requestAnimationFrame(tick);
    }
  });
})();
