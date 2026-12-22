// Sign-in motion (GSAP). The logo builds itself, the card settles in, the contour lines drift slowly.
// Everything is visible without scripting; start states are set here and only when motion is allowed.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
gsap.registerPlugin(ScrollTrigger, SplitText);

let played = false;
export function loginIntro() {
  if (played) return;
  const root = document.querySelector("#view-login");
  if (!root) return;
  played = true;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const q = (s) => root.querySelectorAll(s);
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(q(".logo-mark .tri"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.6, stagger: 0.1 }, 0)
      .from(q(".logo-mark .slash"), { x: 40, y: -60, autoAlpha: 0, duration: 0.7, stagger: 0.12 }, 0.25)
      .from(q(".qtitle, .qtag, form > *"), { y: 14, autoAlpha: 0, duration: 0.5, stagger: 0.05, clearProps: "all" }, 0.5);
    for (const [s, dx, dy, d] of [[".tg1", 18, -12, 8], [".tg2", -14, 14, 9]]) {
      gsap.to(root.querySelector(s), { x: dx, y: dy, duration: d, ease: "sine.inOut", yoyo: true, repeat: -1 });
    }
  });
}

// The sidebar pill slides to the page you opened (it is rebuilt with the menu, so it starts where the last one stood).
let lastY = null;
export function slidePill() {
  const side = document.querySelector("#side"), pill = side?.querySelector(".nav-pill"), cur = side?.querySelector('.nav-item[aria-current="page"]');
  if (!pill) return;
  if (!cur) { pill.style.display = "none"; return; }
  const y = cur.offsetTop, h = cur.offsetHeight;
  pill.style.height = h + "px";
  const still = lastY === null || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || lastY === y) gsap.set(pill, { y }); else gsap.fromTo(pill, { y: lastY }, { y, duration: 0.45, ease: "power3.out" });
  lastY = y;
}

// ---- Opening a page: the title rises word by word, the hero opens like a curtain, figures count up,
// cards and bars arrive as they scroll into view, and the month calendar ripples out from the middle.
// Re-renders of the same page (data refresh) do not replay anything. Reduced motion: nothing moves.
const rtl = () => document.documentElement.dir !== "ltr";
function countUp(el, delay = 0) {
  const raw = el.firstChild?.nodeType === 3 ? el.firstChild.nodeValue : null;
  if (raw == null) return;
  const m = raw.match(/^(\s*[^\d\s-]*\s*)(-?[\d,]*\.?\d+)(\s*[^\d]*)$/);
  if (!m) return;
  const target = parseFloat(m[2].replace(/,/g, ""));
  if (!isFinite(target) || Math.abs(target) < 2) return;
  const dec = (m[2].split(".")[1] || "").length, comma = m[2].includes(",");
  const node = el.firstChild, o = { v: 0 };
  const fmt = (v) => m[1] + (comma ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + m[3];
  gsap.to(o, { v: target, duration: 1.1, delay, ease: "power3.out",
    onUpdate: () => { node.nodeValue = fmt(o.v); }, onComplete: () => { node.nodeValue = raw; } });
}
// A page often renders twice when you open it (once at once, once when its data arrives): both count as opening it.
let lastTab = null, openedAt = 0;
export function pageIn(tab) {
  const now = performance.now();
  if (tab !== lastTab) { lastTab = tab; openedAt = now; }
  const fresh = now - openedAt < 1500;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  if (!fresh || still()) return;
  const main = document.querySelector("#main");
  if (!main) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  const h = main.querySelector(".page-title h2");
  if (h) {
    const sp = SplitText.create(h, { type: "words", aria: "auto" });
    tl.from(sp.words, { yPercent: 70, autoAlpha: 0, duration: 0.55, stagger: 0.07, onComplete: () => sp.revert() }, 0);
    const ic = main.querySelector(".page-title > .ic");
    if (ic) tl.from(ic, { scale: 0, rotation: -90, duration: 0.6, ease: "back.out(2.2)", clearProps: "transform" }, 0);
  }
  const hero = main.querySelector(".hero");
  if (hero) {
    tl.fromTo(hero, { clipPath: "inset(0% 0% 100% 0% round 16px)" }, { clipPath: "inset(0% 0% 0% 0% round 16px)", duration: 0.8, ease: "expo.out", clearProps: "clipPath" }, 0)
      .from(hero.children, { y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.06, clearProps: "transform,opacity,visibility" }, 0.18);
    hero.querySelectorAll(".big, .hero-stats b, .kpi b").forEach((b, i) => countUp(b, 0.3 + i * 0.05));
  }
  const kpis = [...main.querySelectorAll(".kpi")].filter((k) => !k.closest(".hero, details") && k.offsetParent).slice(0, 12);
  if (kpis.length) {
    tl.from(kpis, { y: 26, scale: 0.94, autoAlpha: 0, duration: 0.55, stagger: 0.05, ease: "back.out(1.4)", clearProps: "transform,opacity,visibility" }, 0.12);
    kpis.forEach((k, i) => { const b = k.querySelector("b"); if (b) countUp(b, 0.2 + i * 0.05); });
  }
  const days = main.querySelectorAll(".cal .d");
  if (days.length) gsap.from(days, { scale: 0.3, autoAlpha: 0, duration: 0.45, ease: "back.out(2)", delay: 0.3, stagger: { grid: "auto", from: "center", amount: 0.5 }, clearProps: "transform,opacity,visibility" });
  // cards below: arrive as you scroll to them
  const cards = [...main.querySelectorAll(".card")].filter((c) => !c.classList.contains("hero") && !c.closest("details") && !c.parentElement.closest(".card") && c.offsetParent);
  if (cards.length) {
    gsap.set(cards, { y: 34, autoAlpha: 0 });
    ScrollTrigger.batch(cards, { start: "top 94%", once: true,
      onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity,visibility" }) });
    // never leave a card hidden if the page changes size under it
    gsap.delayedCall(4, () => cards.forEach((c) => { if (c.isConnected && Number(gsap.getProperty(c, "opacity")) === 0 && c.getBoundingClientRect().top < innerHeight) gsap.to(c, { y: 0, autoAlpha: 1, duration: 0.4, clearProps: "transform,opacity,visibility" }); }));
  }
  const fills = [...main.querySelectorAll(".track i, .cbar .fill")].filter((f) => f.offsetParent);
  if (fills.length) ScrollTrigger.batch(fills, { start: "top 96%", once: true,
    onEnter: (b) => gsap.from(b, { scaleX: 0, transformOrigin: rtl() ? "100% 50%" : "0% 50%", duration: 0.9, stagger: 0.04, ease: "power3.out", clearProps: "transform" }) });
}

// ---- Things that answer your hand (mouse only; phones keep it calm) ----
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
let wired = false;
export function wireHands() {
  if (wired) return; wired = true;
  // a soft light follows the mouse over cards; the hero's contour lines lean with it
  document.addEventListener("pointermove", (e) => {
    if (!fine() || still()) return;
    const c = e.target.closest?.(".card, .kpi");
    if (c) { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", `${e.clientX - r.left}px`); c.style.setProperty("--my", `${e.clientY - r.top}px`); }
    const hero = e.target.closest?.(".hero");
    if (hero) { const r = hero.getBoundingClientRect(); gsap.to(hero, { "--hx": `${((e.clientX - r.left) / r.width - 0.5) * 30}px`, "--hy": `${((e.clientY - r.top) / r.height - 0.5) * 20}px`, duration: 0.8, ease: "power3.out", overwrite: "auto" }); }
  }, { passive: true });
  // the main buttons lean toward the mouse and spring back
  let cur = null, qx, qy;
  document.addEventListener("pointermove", (e) => {
    if (!fine() || still()) return;
    const b = e.target.closest?.("#main .btn.primary, .qcard .btn.primary");
    if (b !== cur) {
      if (cur) gsap.to(cur, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
      cur = b;
      if (b) { qx = gsap.quickTo(b, "x", { duration: 0.35, ease: "power3" }); qy = gsap.quickTo(b, "y", { duration: 0.35, ease: "power3" }); }
    }
    if (cur) { const r = cur.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3); }
  }, { passive: true });
  // on phones: the tab you tap in the bottom bar gives a small hop
  document.addEventListener("click", (e) => {
    const n = e.target.closest?.(".bottom .nav-item .ic, .bottom .nav-item");
    if (!n || still()) return;
    const ic = (n.classList.contains("ic") ? n : n.querySelector(".ic"));
    if (ic) gsap.fromTo(ic, { y: 0, scale: 1 }, { keyframes: [{ y: -6, scale: 1.18, duration: 0.16, ease: "power2.out" }, { y: 0, scale: 1, duration: 0.45, ease: "back.out(3)" }] });
  });
  // a new notice drops in from the side
  const box = document.querySelector("#toasts");
  if (box) new MutationObserver((ms) => { if (still()) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) gsap.from(n, { x: rtl() ? -40 : 40, autoAlpha: 0, scale: 0.92, duration: 0.5, ease: "back.out(1.8)", clearProps: "all" }); }).observe(box, { childList: true });
}

// ---- GSAP 3.15: open and close are two different feelings (easeReverse) ----
// Every panel below opens with a soft ease and closes by reversing the same tween with a quicker ease.
// If you change your mind halfway (close while it is still opening), GSAP reverses from where it stands: no jump.
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const TW = new WeakMap();

// header menu (theme, language, refresh, sign out)
export function popMotion(el, open, done) {
  if (still()) { done?.(); return; }
  let t = TW.get(el);
  if (!t) {
    t = gsap.fromTo(el, { autoAlpha: 0, y: -10, scale: 0.94 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.34, ease: "back.out(1.7)", easeReverse: "power2.in", paused: true, transformOrigin: "50% 0" });
    TW.set(el, t);
  }
  t.eventCallback("onReverseComplete", open ? null : () => done?.());
  if (open) t.timeScale(1).play(); else t.timeScale(1.6).reverse();
}

// bottom sheet (المزيد): rises softly, drops away fast
export function sheetOpen(dlg) {
  dlg.showModal();
  if (still()) return;
  let t = TW.get(dlg);
  if (!t) {
    t = gsap.fromTo(dlg, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: "expo.out", easeReverse: "power3.in", paused: true });
    TW.set(dlg, t);
  }
  t.eventCallback("onReverseComplete", null);
  t.timeScale(1).play(0);
}
export function sheetClose(dlg) {
  if (!dlg.open) return;
  const t = TW.get(dlg);
  if (still() || !t) { dlg.close(); return; }
  t.eventCallback("onReverseComplete", () => dlg.close());
  t.timeScale(1.5).reverse();
}

// confirm dialog: settles in with a small bounce
export function dialogIn(dlg) {
  if (still()) return;
  gsap.fromTo(dlg, { autoAlpha: 0, scale: 0.92, y: 12 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.36, ease: "back.out(1.6)", clearProps: "all" });
}

// folds (details.fold): the body grows open and shuts quicker; a second tap halfway turns it around smoothly
export function foldClick(ev) {
  const sum = ev.target.closest("details.fold > summary");
  if (!sum || still()) return;
  const d = sum.parentElement, body = d.querySelector(":scope > .body");
  if (!body) return;
  ev.preventDefault();
  let t = TW.get(d);
  const closing = d.open && !(t && t.reversed() && t.isActive());
  if (!closing) {
    d.open = true;
    if (t && t.isActive()) { t.eventCallback("onReverseComplete", null); t.timeScale(1).play(); return; }
    t = gsap.fromTo(body, { height: 0, autoAlpha: 0, overflow: "hidden" },
      { height: "auto", autoAlpha: 1, duration: 0.45, ease: "power3.out", easeReverse: "power2.in",
        onComplete: () => gsap.set(body, { clearProps: "height,overflow" }) });
    TW.set(d, t);
    return;
  }
  if (!t) {
    t = gsap.fromTo(body, { height: 0, autoAlpha: 0, overflow: "hidden" },
      { height: "auto", autoAlpha: 1, duration: 0.45, ease: "power3.out", easeReverse: "power2.in", immediateRender: false });
    t.progress(1);
    TW.set(d, t);
  }
  gsap.set(body, { overflow: "hidden" });
  t.eventCallback("onReverseComplete", () => { d.open = false; gsap.set(body, { clearProps: "all" }); TW.delete(d); });
  t.timeScale(1.4).reverse();
}
