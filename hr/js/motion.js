// Sign-in motion (GSAP). The logo builds itself, the card settles in, the contour lines drift slowly.
// Everything is visible without scripting; start states are set here and only when motion is allowed.
import { gsap } from "gsap";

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

// Cards and figures settle in when you open a page (not on every refresh of the same page).
let lastTab = null;
export function pageIn(tab) {
  const fresh = tab !== lastTab; lastTab = tab;
  if (!fresh || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const els = [...document.querySelectorAll("#main .panel .kpi, #main .panel .card")].slice(0, 14);
  const fills = [...document.querySelectorAll("#main .panel .track i, #main .panel .cbar .fill")].slice(0, 40);
  if (fills.length) gsap.from(fills, { scaleX: 0, duration: 0.9, delay: 0.25, stagger: 0.03, ease: "power3.out", clearProps: "transform" });
  if (els.length) gsap.from(els, { y: 24, autoAlpha: 0, filter: "blur(6px)", stagger: 0.06, duration: 0.6, ease: "power3.out", clearProps: "filter,transform,opacity,visibility" });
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
