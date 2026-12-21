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
