"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import type { SceneController as Controller } from "@/hooks/useSceneController";

gsap.registerPlugin(Observer);

/**
 * Input layer: wheel, swipe and keyboard all drive the same scene controller.
 * Renders nothing.
 */
export default function SceneController({ controller }: { controller: Controller }) {
  const ref = useRef(controller);
  ref.current = controller;

  useEffect(() => {
    let locked = false;
    const guard = (fn: () => void) => {
      if (locked || ref.current.phase !== "main") return;
      locked = true;
      fn();
      gsap.delayedCall(0.75, () => {
        locked = false;
      });
    };

    const observer = Observer.create({
      target: window,
      type: "wheel,touch",
      tolerance: 46,
      wheelSpeed: -1,
      onUp: () => guard(() => ref.current.next()),
      onDown: () => guard(() => ref.current.previous()),
      onLeft: () => guard(() => ref.current.next()),
      onRight: () => guard(() => ref.current.previous()),
    });

    const onKey = (e: KeyboardEvent) => {
      const c = ref.current;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (c.phase === "intro") {
        if (e.key === "Escape" || e.key === "Enter") c.finishIntro();
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") c.next();
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") c.previous();
      else if (e.key === " " && tag !== "BUTTON" && tag !== "A") {
        e.preventDefault();
        c.togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      observer.kill();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
