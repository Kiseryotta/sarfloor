/* ============================================================
   sarfloor — script.js
   Calculator · IntersectionObserver reveal · form · lightbox · sticky CTA
   TODO: подключить Formspree / API для реальной отправки заявок
   ============================================================ */

/* ─────────── Цены (placeholder) ───────────
   // заполнить реальными ценами
   Усреднённые рыночные ставки для Саратова, ₽. */
const PRICES = {
  material: {            // укладка, ₽/м²
    laminate:   400,     // ламинат
    parquet:    700,     // паркетная доска
    engineered: 800,     // инженерная доска
    vinyl:      600,     // кварц-винил / SPC
    solid:     1500,     // массивная доска (премиум)
  },
  base: {                // подготовка основания, ₽/м²
    ready:        0,     // ровное, готово
    screed:     600,     // стяжка
    waterproof: 250,     // гидроизоляция
    full:       850,     // полный комплекс (стяжка + гидроизоляция)
  },
  demolition: 150,       // демонтаж старого покрытия, ₽/м²
  plinth:     200,       // плинтус, ₽/пог.м
  urgentRate: 0.20,      // срочность, +20% к работам
};

const MATERIAL_LABELS = {
  laminate: "Ламинат",
  parquet: "Паркетная доска",
  engineered: "Инженерная доска",
  vinyl: "Кварц-винил / SPC",
  solid: "Массивная доска",
};
const BASE_LABELS = {
  ready: "Основание готово",
  screed: "Стяжка",
  waterproof: "Гидроизоляция",
  full: "Полный комплекс подготовки",
};

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const fmt = (n) => Math.round(n).toLocaleString("ru-RU");
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  initYear();
  initHeaderScroll();
  initSmoothScroll();
  initReveal();
  initStickyCta();
  initCalculator();
  initForm();
  initLightbox();
});

/* ─────────── Footer year ─────────── */
function initYear() {
  const el = $("[data-year]");
  if (el) el.textContent = new Date().getFullYear();
}

/* ─────────── Header: transparent over hero, solid on scroll ─────────── */
function initHeaderScroll() {
  const header = $("[data-header]");
  if (!header) return;
  const onScroll = () => header.classList.toggle("is-solid", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ─────────── Smooth scroll for anchor CTAs ─────────── */
function initSmoothScroll() {
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    });
  });
}

/* ─────────── Reveal on scroll ─────────── */
function initReveal() {
  const els = $$(".reveal");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        el.style.transitionDelay = `${Math.min(i * 60, 180)}ms`;
        el.classList.add("is-in");
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
}

/* ─────────── Sticky mobile CTA ─────────── */
function initStickyCta() {
  const cta = $("[data-sticky-cta]");
  const hero = $(".hero");
  const calc = $("#calculator");
  if (!cta || !hero) return;
  cta.hidden = false;

  if (!("IntersectionObserver" in window)) { cta.classList.add("is-visible"); return; }

  let pastHero = false, inCalc = false;
  // show only after hero scrolled away AND while NOT in calculator
  // (the calculator has its own sticky bottom nav on mobile)
  const update = () => cta.classList.toggle("is-visible", pastHero && !inCalc);

  new IntersectionObserver((entries) => {
    entries.forEach((e) => { pastHero = !e.isIntersecting; update(); });
  }, { threshold: 0 }).observe(hero);

  if (calc) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => { inCalc = e.isIntersecting; update(); });
    }, { threshold: 0.15 }).observe(calc);
  }
}

/* ============================================================
   Calculator
   ============================================================ */
function initCalculator() {
  const calc = $(".calc");
  if (!calc) return;

  const track = $("[data-track]", calc);
  const steps = $$(".calc-step", calc);
  const fill = $("[data-progress]", calc);
  const stepCurrentEl = $("[data-step-current]", calc);
  const prevBtn = $("[data-prev]", calc);
  const nextBtn = $("[data-next]", calc);
  const total = steps.length;
  let current = 1;

  // Step 2: range <-> number sync
  const range = $("#area-range", calc);
  const areaInput = $("#area-input", calc);
  const syncFromRange = () => { areaInput.value = range.value; };
  const syncFromInput = () => {
    let v = parseInt(areaInput.value, 10);
    if (isNaN(v)) return;
    range.value = Math.min(Math.max(v, +range.min), +range.max);
  };
  range.addEventListener("input", syncFromRange);
  areaInput.addEventListener("input", syncFromInput);

  // Step 4: plinth subfield toggle
  const plinthOpt = $("#opt-plinth", calc);
  const plinthField = $('[data-subfield="plinth"]', calc);
  plinthOpt.addEventListener("change", () => {
    plinthField.hidden = !plinthOpt.checked;
  });

  function goTo(step) {
    current = Math.min(Math.max(step, 1), total);
    track.style.transform = `translateX(-${(current - 1) * 100}%)`;
    fill.style.width = `${(current / total) * 100}%`;
    stepCurrentEl.textContent = current;
    steps.forEach((s, i) => s.classList.toggle("is-active", i === current - 1));
    prevBtn.hidden = current === 1;
    nextBtn.textContent = current === total ? "Готово" : "Далее";
    nextBtn.hidden = current === total;

    if (current === total) computeEstimate();
  }

  nextBtn.addEventListener("click", () => goTo(current + 1));
  prevBtn.addEventListener("click", () => goTo(current - 1));

  function getState() {
    const material = ($('input[name="material"]:checked', calc) || {}).value || "laminate";
    const base = ($('input[name="base"]:checked', calc) || {}).value || "ready";
    const area = Math.max(parseFloat(areaInput.value) || 0, 0);
    const demolition = $("#opt-demo", calc).checked;
    const plinth = plinthOpt.checked;
    const plinthMeters = plinth ? Math.max(parseFloat($("#plinth-input", calc).value) || 0, 0) : 0;
    const urgent = $("#opt-urgent", calc).checked;
    return { material, base, area, demolition, plinth, plinthMeters, urgent };
  }

  function computeEstimate() {
    const s = getState();
    const layingCost = PRICES.material[s.material] * s.area;
    const baseCost = PRICES.base[s.base] * s.area;
    const demoCost = s.demolition ? PRICES.demolition * s.area : 0;
    const plinthCost = s.plinthMeters * PRICES.plinth;
    // срочность считается от работ (укладка + подготовка + демонтаж + плинтус)
    const worksSubtotal = layingCost + baseCost + demoCost + plinthCost;
    const urgentCost = s.urgent ? worksSubtotal * PRICES.urgentRate : 0;
    const grand = worksSubtotal + urgentCost;

    const rows = [
      { label: `Укладка · ${MATERIAL_LABELS[s.material]} · ${fmt(s.area)} м²`, value: layingCost },
    ];
    if (baseCost > 0) rows.push({ label: `Подготовка · ${BASE_LABELS[s.base]}`, value: baseCost });
    if (demoCost > 0) rows.push({ label: `Демонтаж старого покрытия`, value: demoCost });
    if (plinthCost > 0) rows.push({ label: `Плинтус · ${fmt(s.plinthMeters)} пог.м`, value: plinthCost });
    if (urgentCost > 0) rows.push({ label: `Срочность · +20%`, value: urgentCost });

    const rowsEl = $("[data-estimate-rows]", calc);
    rowsEl.innerHTML = rows.map((r) =>
      `<div class="estimate-row"><span>${r.label}</span><span>${fmt(r.value)} ₽</span></div>`
    ).join("");

    countUp($("[data-total]", calc), grand);

    // store summary for lead form
    calc.dataset.summary = buildSummary(s, rows, grand);
  }

  function buildSummary(s, rows, grand) {
    const lines = [
      "Расчёт с сайта:",
      ...rows.map((r) => `• ${r.label}: ${fmt(r.value)} ₽`),
      `ИТОГО: ${fmt(grand)} ₽`,
    ];
    return lines.join("\n");
  }

  // "Оставить заявку с этим расчётом"
  $("[data-to-form]", calc).addEventListener("click", () => {
    const summary = calc.dataset.summary || "";
    const message = $("#lead-message");
    if (message && summary) {
      message.value = summary;
      message.dispatchEvent(new Event("input")); // float the label
    }
    const form = document.querySelector("#contact");
    const top = form.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    setTimeout(() => { const n = $("#lead-name"); if (n) n.focus({ preventScroll: true }); }, prefersReduced ? 0 : 600);
  });

  goTo(1);
}

/* ─────────── Count-up animation ─────────── */
function countUp(el, target) {
  if (prefersReduced) { el.textContent = fmt(target); return; }
  const duration = 700;
  const start = performance.now();
  const from = 0;
  function frame(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
    el.textContent = fmt(from + (target - from) * eased);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ============================================================
   Lead form
   ============================================================ */
function initForm() {
  const form = $("#lead-form");
  if (!form) return;
  const success = $("[data-success]", form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#lead-name").value.trim();
    const phone = $("#lead-phone").value.trim();
    if (!name || !phone) {
      if (!name) $("#lead-name").focus();
      else $("#lead-phone").focus();
      return;
    }

    const message = $("#lead-message").value.trim();
    const payload = `Заявка sarfloor\nИмя: ${name}\nТелефон: ${phone}` + (message ? `\n${message}` : "");

    // copy to clipboard as a stand-in for backend submission
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).catch(() => {});
    }

    // TODO: отправить payload на Formspree / API

    if (success) {
      success.hidden = false;
      success.focus?.();
    }
  });
}

/* ============================================================
   Lightbox
   ============================================================ */
function initLightbox() {
  const modal = $("[data-lightbox-modal]");
  if (!modal) return;
  const titleEl = $("#lb-title", modal);
  const metaEl = $(".lightbox-meta", modal);
  const descEl = $(".lightbox-desc", modal);
  let lastFocused = null;

  function open(card) {
    lastFocused = card;
    titleEl.textContent = card.dataset.title || "";
    metaEl.textContent = card.dataset.meta || "";
    descEl.textContent = card.dataset.desc || "";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $(".lightbox-x", modal).focus();
    document.addEventListener("keydown", onKey);
  }
  function close() {
    modal.hidden = true;
    document.body.style.overflow = "";
    document.removeEventListener("keydown", onKey);
    if (lastFocused) lastFocused.focus();
  }
  function onKey(e) {
    if (e.key === "Escape") close();
    if (e.key === "Tab") trapFocus(e);
  }
  function trapFocus(e) {
    const focusables = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', modal)
      .filter((el) => !el.hidden && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  $$("[data-lightbox]").forEach((card) => card.addEventListener("click", () => open(card)));
  $$("[data-lightbox-close]", modal).forEach((el) => el.addEventListener("click", close));
}
