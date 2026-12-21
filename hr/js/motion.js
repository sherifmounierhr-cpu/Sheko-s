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
