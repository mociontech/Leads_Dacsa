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
