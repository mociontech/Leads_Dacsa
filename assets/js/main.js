/* ==========================================================================
   DACSA — Scripts del sitio
   ========================================================================== */

/**
 * URL del Web App de Google Apps Script que guarda el lead en Google Sheets
 * y envía el correo de aviso. Ver README.md, sección "Formulario de leads".
 * Pega aquí la URL que termina en /exec.
 */
const FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycbxk7AjyNrrsu3sXUFhZShJ0I8JrMrY3VwjZqN9vtym-mKv6bypbCGR84COYFaPMUNoP/exec";

(function () {
  "use strict";

  /* ---------- Menú móvil ---------- */
  const nav = document.querySelector(".main-nav");
  const openBtn = document.querySelector(".nav-toggle");
  const closeBtn = document.querySelector(".nav-close");

  function setNav(open) {
    if (!nav) return;
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    if (openBtn) openBtn.setAttribute("aria-expanded", String(open));
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener("click", () => setNav(true));
  if (closeBtn) closeBtn.addEventListener("click", () => setNav(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav && nav.classList.contains("is-open")) setNav(false);
  });

  /* ---------- Carruseles simples ---------- */
  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const slides = Array.from(root.querySelectorAll("[data-slide]"));
    const dotsWrap = root.querySelector("[data-dots]");
    if (slides.length === 0) return;
    if (slides.length === 1) {
      // Un solo elemento: sin puntos ni flechas.
      root.querySelectorAll("[data-dots], [data-prev], [data-next]").forEach((el) => { el.hidden = true; });
      return;
    }
    let index = Math.max(0, slides.findIndex((s) => s.classList.contains("is-active")));

    const dots = slides.map((_, i) => {
      if (!dotsWrap) return null;
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Ir a la diapositiva " + (i + 1));
      b.addEventListener("click", () => show(i));
      dotsWrap.appendChild(b);
      return b;
    });

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle("is-active", n === index));
      dots.forEach((d, n) => d && d.classList.toggle("is-active", n === index));
    }

    const prev = root.querySelector("[data-prev]");
    const next = root.querySelector("[data-next]");
    if (prev) prev.addEventListener("click", () => show(index - 1));
    if (next) next.addEventListener("click", () => show(index + 1));
    if (slides.length < 2) {
      if (prev) prev.hidden = true;
      if (next) next.hidden = true;
    }
    show(index);
  });

  /* ---------- Servicios en móvil: una tarjeta a la vez con flechas ---------- */
  const svcGrid = document.querySelector(".services-grid");
  if (svcGrid) {
    const step = (dir) => {
      const items = Array.from(svcGrid.children).sort(
        (a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left
      );
      const x0 = svcGrid.getBoundingClientRect().left;
      let cur = items.findIndex((li) => Math.abs(li.getBoundingClientRect().left - x0) < 20);
      if (cur < 0) cur = 0;
      const target = items[(cur + dir + items.length) % items.length];
      svcGrid.scrollBy({ left: target.getBoundingClientRect().left - x0, behavior: "smooth" });
    };
    const p = document.querySelector("[data-svc-prev]");
    const n = document.querySelector("[data-svc-next]");
    if (p) p.addEventListener("click", () => step(-1));
    if (n) n.addEventListener("click", () => step(1));
  }

  /* ---------- Servicios en PC: la tarjeta se abre en el mismo lugar ----------
     Cada servicio conserva su propia página (sirve para compartir el enlace y
     para buscadores); aquí solo se cambia el bloque con un fundido. */
  const isDesktop = window.matchMedia("(min-width: 861px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (document.querySelector(".services-board")) {
    const pages = {};
    const load = (url) => {
      if (!pages[url]) {
        pages[url] = fetch(url).then((r) => {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.text();
        }).then((html) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const board = doc.querySelector(".services-board");
          if (!board) throw new Error("Sin bloque de servicios");
          return { board, title: doc.title };
        });
        pages[url].catch(() => { delete pages[url]; });
      }
      return pages[url];
    };

    let turn = 0;
    const swap = (url) => {
      const mine = ++turn;
      return load(url).then(({ board, title }) => {
        if (mine !== turn) return;
        document.querySelectorAll(".services-swap__old").forEach((el) => el.remove());
        const old = document.querySelector(".services-board");
        const next = document.importNode(board, true);
        let wrap = old.closest(".services-swap");
        if (!wrap) {
          wrap = document.createElement("div");
          wrap.className = "services-swap";
          old.replaceWith(wrap);
          wrap.appendChild(old);
        }
        wrap.insertBefore(next, old);
        document.title = title;
        if (calm) { old.remove(); return; }
        old.classList.add("services-swap__old");
        old.setAttribute("aria-hidden", "true");
        old.inert = true;
        const img = next.querySelector(".service-detail__img");
        const ready = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
        ready.then(() => requestAnimationFrame(() => {
          old.classList.add("is-out");
          setTimeout(() => old.remove(), 400);
        }));
      });
    };

    document.addEventListener("click", (e) => {
      const card = e.target.closest("a.service-card");
      if (!card || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      if (!isDesktop.matches) {
        // En celular la tarjeta del carrusel ya trae el texto completo.
        if (card.closest(".services-grid")) e.preventDefault();
        return;
      }
      e.preventDefault();
      swap(card.href).then(() => {
        history.pushState({ svc: true }, "", card.href);
        const h = document.querySelector(".services-board:not(.services-swap__old) .service-detail h2");
        if (h) { h.tabIndex = -1; h.style.outline = "none"; h.focus({ preventScroll: true }); }
      }).catch(() => { window.location.href = card.href; });
    });
    window.addEventListener("popstate", () => {
      swap(window.location.href).catch(() => window.location.reload());
    });
  }

  /* ---------- Clientes: logos en movimiento ---------- */
  const logos = document.querySelector(".logos-band .logos");
  if (logos && !calm) {
    const imgs = Array.from(logos.querySelectorAll("img"));
    const wPc = [143, 114, 123, 152];
    const wMob = [110, 88, 98, 119];
    const build = (mod, rows) => {
      const box = document.createElement("div");
      box.className = "logos-marquee logos-marquee--" + mod;
      box.setAttribute("aria-hidden", "true");
      rows.forEach((idx) => {
        const row = document.createElement("div");
        row.className = "logos-marquee__row";
        const track = document.createElement("div");
        track.className = "logos-marquee__track";
        // Dos mitades iguales y cada una más ancha que la pantalla: el bucle no se nota.
        const reps = mod === "pc" ? 6 : 8;
        for (let r = 0; r < reps; r++) {
          idx.forEach((i) => {
            const im = imgs[i].cloneNode();
            im.alt = "";
            im.loading = "eager";
            im.style.setProperty("--w-pc", wPc[i]);
            im.style.setProperty("--w-mob", wMob[i]);
            track.appendChild(im);
          });
        }
        track.style.setProperty("--dur", mod === "pc" ? "60s" : "36s");
        row.appendChild(track);
        box.appendChild(row);
      });
      logos.after(box);
    };
    build("pc", [[0, 1, 2, 3]]);
    build("mob", [[0, 1], [2, 3]]);
    logos.parentElement.classList.add("has-marquee");
  }

  /* ---------- Movimiento al hacer scroll ---------- */
  if (!calm && "IntersectionObserver" in window) {
    /* Contadores: de 0 a la cifra cuando aparecen */
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        countIO.unobserve(en.target);
        const el = en.target;
        const end = el.dataset.final;
        const m = end.match(/^(\+?)([\d,]+)(%?)$/);
        const goal = Number(m[2].replace(/,/g, ""));
        const comma = m[2].indexOf(",") > -1;
        const t0 = performance.now();
        const tick = (t) => {
          const k = Math.min(1, Math.max(0, (t - t0) / 1800));
          const v = Math.round(goal * (1 - Math.pow(1 - k, 3)));
          el.textContent = k < 1 ? m[1] + (comma ? v.toLocaleString("en-US") : v) + m[3] : end;
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll(".kpi__num, .stat-box strong").forEach((el) => {
      const txt = el.textContent.trim();
      if (!/^\+?[\d,]+%?$/.test(txt)) return;
      el.dataset.final = txt;
      countIO.observe(el);
    });

    /* Aparición: los bloques suben con un fundido */
    const groups = [
      ".hero__content > *", ".kpis__grid > *", ".kpis__caption", ".split__media", ".split__body > *",
      ".services-band .section-heading > .eyebrow, .services-band .section-heading > h2", ".services-band__grid > li",
      ".sectors__heading", ".sectors__list > li", ".sectors__cta", ".lead h2", ".lead-form",
      ".about__intro", ".about__text > p", ".mv__card", ".mv__media", ".video-block",
      ".benefits .section-heading", ".benefits__list > li", ".why h2", ".why p", ".stat-box",
      ".intro-band .container > *", ".services-board .container > .btn", ".trust .container > *",
      ".testimonials .section-heading", ".testimonials__carousel"
    ];
    const showIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        showIO.unobserve(en.target);
        const el = en.target;
        el.classList.add("is-in");
        // Al terminar se quitan las clases para no interferir con los hover.
        setTimeout(() => { el.classList.remove("rv", "is-in"); el.style.removeProperty("--rv-d"); }, 1600);
      });
    }, { threshold: 0.12 });
    groups.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        const i = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.setProperty("--rv-d", Math.min(i, 5) * 0.09 + "s");
        el.classList.add("rv");
        showIO.observe(el);
      });
    });

    /* Parallax */
    const items = [];
    const addBg = (host) => {
      host.classList.add("plx-host");
      const clip = document.createElement("div");
      clip.className = "plx";
      clip.setAttribute("aria-hidden", "true");
      const img = document.createElement("div");
      img.className = "plx__img";
      clip.appendChild(img);
      host.prepend(clip);
      return img;
    };
    const hero = document.querySelector(".hero");
    const heroImg = hero && addBg(hero);
    document.querySelectorAll(".kpis, .services-band, .benefits, .why, .testimonials").forEach((s) => {
      items.push({ el: addBg(s), ref: s, amp: -55, prop: "transform" });
    });
    document.querySelectorAll(".split__media, .video-block").forEach((box) => {
      const im = box.querySelector("img");
      if (!im) return;
      box.classList.add("plx-photo");
      items.push({ el: im, ref: box, pct: -4.5 });
    });
    document.querySelectorAll(".lead__mark").forEach((im) => {
      items.push({ el: im, ref: im.parentElement, amp: 60 });
    });
    const sectors = document.querySelector(".sectors");
    if (sectors) {
      const panels = document.createElement("div");
      panels.className = "sectors__panels";
      panels.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 4; i++) {
        const d = document.createElement("div");
        const pic = document.createElement("i");
        pic.style.backgroundPositionX = (i * 100) / 3 + "%";
        d.appendChild(pic);
        panels.appendChild(d);
        items.push({ el: pic, ref: sectors, pct: i % 2 ? 4.5 : -4.5 });
      }
      sectors.prepend(panels);
      sectors.classList.add("plx-host");
    }

    let queued = false;
    const paint = () => {
      queued = false;
      const vh = window.innerHeight;
      if (hero) {
        const h = hero.offsetHeight;
        const y = Math.min(Math.max(window.scrollY, 0), h);
        heroImg.style.transform = "translate3d(0," + (y * 0.3).toFixed(1) + "px,0)";
      }
      items.forEach((it) => {
        const r = it.ref.getBoundingClientRect();
        if (!r.height || r.bottom < -100 || r.top > vh + 100) return;
        const k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / ((vh + r.height) / 2)));
        const v = it.pct ? (k * it.pct).toFixed(2) + "%" : (k * it.amp).toFixed(1) + "px";
        if (it.prop) it.el.style.transform = "translate3d(0," + v + ",0)";
        else it.el.style.translate = "0 " + v;
      });
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    window.addEventListener("load", ask);
    paint();
  }

  /* ---------- Formulario de leads ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^[0-9+()\s-]{8,20}$/;

  document.querySelectorAll("form.lead-form").forEach((form) => {
    const status = form.querySelector(".form-status");
    const button = form.querySelector('button[type="submit"]');

    function setStatus(msg, type) {
      status.textContent = msg;
      status.className = "form-status" + (type ? " form-status--" + type : "");
    }

    function validate() {
      let ok = true;
      form.querySelectorAll("[required]").forEach((field) => {
        let valid = field.type === "checkbox" ? field.checked : field.value.trim() !== "";
        if (valid && field.type === "email") valid = EMAIL_RE.test(field.value.trim());
        if (valid && field.type === "tel") valid = PHONE_RE.test(field.value.trim());
        field.classList.toggle("is-invalid", !valid);
        field.setAttribute("aria-invalid", String(!valid));
        if (!valid) ok = false;
      });
      return ok;
    }

    form.addEventListener("input", (e) => {
      if (e.target.classList.contains("is-invalid")) {
        e.target.classList.remove("is-invalid");
        e.target.removeAttribute("aria-invalid");
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!validate()) {
        setStatus("Revisa los campos marcados y acepta el aviso de privacidad.", "error");
        const firstInvalid = form.querySelector(".is-invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (!FORM_ENDPOINT || FORM_ENDPOINT.indexOf("http") !== 0) {
        setStatus("El formulario aún no está conectado. Configura FORM_ENDPOINT en assets/js/main.js.", "error");
        return;
      }

      const data = new URLSearchParams();
      new FormData(form).forEach((value, key) => data.append(key, String(value).trim()));
      data.append("pagina", document.title);
      data.append("url", window.location.href);

      button.disabled = true;
      const label = button.textContent;
      button.textContent = "Enviando…";
      setStatus("", "");

      try {
        // Petición "simple" (sin preflight CORS) compatible con Apps Script.
        const res = await fetch(FORM_ENDPOINT, { method: "POST", body: data });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.ok === false) throw new Error(json.error || "Error " + res.status);

        form.reset();
        setStatus("¡Gracias! Recibimos tus datos y un especialista te contactará muy pronto.", "ok");
      } catch (err) {
        setStatus("No pudimos enviar tus datos. Intenta de nuevo o llámanos al 56 19 88 28 39.", "error");
        if (window.console) console.error("Lead form:", err);
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  });

  /* ---------- Año en el footer ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
