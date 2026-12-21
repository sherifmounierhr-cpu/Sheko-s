// Sign-in motion (GSAP). The ridge lines draw themselves, the sun rises, the words and the form settle in.
// Everything is visible without scripting; the start states are set here, only when motion is allowed.
import { gsap } from "gsap";

let played = false;
export function loginIntro() {
  if (played) return;
  const root = document.querySelector("#view-login");
  if (!root) return;
  played = true;
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const q = (s) => root.querySelectorAll(s);
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(q(".ridge path"), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, stagger: 0.18, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 0)
      .from(q(".ridge .sun"), { y: 46, autoAlpha: 0, duration: 1.3, ease: "power2.out" }, 0.35)
      .from(q(".art .logo"), { y: -10, autoAlpha: 0, duration: 0.7 }, 0.2)
      .from(q(".art .say > *"), { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.12 }, 0.5)
      .from(q(".card .brand, .card form > *"), { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.07, clearProps: "all" }, 0.35);
    // a slight drift of the ridges with the pointer, on desktop only
    if (matchMedia("(pointer: fine)").matches) {
      const layers = [[".r3", 6], [".r2", 12], [".r1", 20]].map(([s, d]) => ({ el: root.querySelector(s), d, to: gsap.quickTo(root.querySelector(s), "x", { duration: 0.9, ease: "power3" }) }));
      const move = (e) => { const k = e.clientX / innerWidth - 0.5; for (const l of layers) l.to(k * l.d); };
      addEventListener("pointermove", move, { passive: true });
      return () => removeEventListener("pointermove", move);
    }
  });
}
