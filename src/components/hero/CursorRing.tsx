"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { siteContent } from "@/data/siteContent";

/** Thin ring that trails the pointer; shows a hint over the bouquet. Desktop only (see CSS). */
export default function CursorRing({ hint }: { hint: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const toX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const toY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    let shown = false;
    const onMove = (e: PointerEvent) => {
      if (!shown) {
        shown = true;
        gsap.set(el, { x: e.clientX, y: e.clientY });
        el.dataset.ready = "true";
      }
      toX(e.clientX);
      toY(e.clientY);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.killTweensOf(el);
    };
  }, []);

  return (
    <div className="cursor-ring" ref={ref} data-hint={hint} aria-hidden="true">
      <span className="cursor-ring__label eyebrow">{siteContent.ui.cursorHint}</span>
    </div>
  );
}
