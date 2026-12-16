import gsap from "gsap";

/** Shared easing names so every motion on the site feels related. */
export const EASE = {
  enter: "power4.out",
  exit: "power2.in",
  swap: "power3.inOut",
} as const;

/**
 * Slide masked lines up into view, one after another.
 * `lines` are the inner elements of `.line-mask` wrappers.
 */
export function revealLines(
  lines: Element[] | NodeListOf<Element>,
  { delay = 0, stagger = 0.07, duration = 1.05 } = {},
) {
  return gsap.fromTo(
    lines,
    { yPercent: 112, autoAlpha: 0 },
    { yPercent: 0, autoAlpha: 1, duration, delay, stagger, ease: EASE.enter, overwrite: true },
  );
}

/** Push masked lines up and out. */
export function hideLines(
  lines: Element[] | NodeListOf<Element>,
  { stagger = 0.025, duration = 0.42 } = {},
) {
  return gsap.to(lines, {
    yPercent: -112,
    autoAlpha: 0,
    duration,
    stagger,
    ease: EASE.exit,
    overwrite: true,
  });
}

/** Soft fade + rise for small supporting elements. */
export function fadeUp(targets: gsap.TweenTarget, { delay = 0, duration = 0.9, y = 14 } = {}) {
  return gsap.fromTo(
    targets,
    { y, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration, delay, ease: "power3.out", overwrite: true },
  );
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
