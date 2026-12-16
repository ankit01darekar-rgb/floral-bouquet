"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { siteContent, SCENE_COUNT, FINAL_INDEX } from "@/data/siteContent";

export type Phase = "intro" | "main";

export interface SceneState {
  phase: Phase;
  /** 0 … slides.length-1 are bouquets, FINAL_INDEX is the closing section. */
  index: number;
  previousIndex: number;
  /** +1 forwards, -1 backwards — drives the direction of the petal gust. */
  direction: 1 | -1;
  isPlaying: boolean;
}

export interface SceneController extends SceneState {
  isFinal: boolean;
  goTo: (index: number) => void;
  next: () => void;
  previous: () => void;
  togglePlay: () => void;
  finishIntro: () => void;
  /** Element that receives the `--scene-progress` CSS variable (0 → 1). */
  progressTarget: React.RefObject<HTMLDivElement | null>;
}

/**
 * Single source of truth for which scene is showing.
 * HTML, the Three.js scene and the progress bar all read from here,
 * so they can never drift apart — even when the visitor clicks rapidly.
 */
export function useSceneController(previewIndex?: number): SceneController {
  const { timings } = siteContent;
  const [state, setState] = useState<SceneState>({
    phase: previewIndex === undefined ? "intro" : "main",
    index: previewIndex ?? 0,
    previousIndex: previewIndex ?? 0,
    direction: 1,
    isPlaying: previewIndex === undefined && timings.autoplay,
  });
  const progressTarget = useRef<HTMLDivElement | null>(null);
  const [tabVisible, setTabVisible] = useState(true);

  const goTo = useCallback((target: number) => {
    setState((s) => {
      const index = ((target % SCENE_COUNT) + SCENE_COUNT) % SCENE_COUNT;
      if (s.phase !== "main" || index === s.index) return s;
      return {
        ...s,
        index,
        previousIndex: s.index,
        direction: index > s.index ? 1 : -1,
      };
    });
  }, []);

  const next = useCallback(() => {
    setState((s) => {
      if (s.phase !== "main") return s;
      const atEnd = s.index === SCENE_COUNT - 1;
      if (atEnd && !timings.loop) return s;
      return {
        ...s,
        index: atEnd ? 0 : s.index + 1,
        previousIndex: s.index,
        direction: 1,
      };
    });
  }, [timings.loop]);

  const previous = useCallback(() => {
    setState((s) => {
      if (s.phase !== "main" || s.index === 0) return s;
      return { ...s, index: s.index - 1, previousIndex: s.index, direction: -1 };
    });
  }, []);

  const togglePlay = useCallback(() => {
    setState((s) => ({ ...s, isPlaying: !s.isPlaying }));
  }, []);

  const finishIntro = useCallback(() => {
    setState((s) => (s.phase === "intro" ? { ...s, phase: "main" } : s));
  }, []);

  // Pause everything while the tab is hidden.
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Auto-progress + progress bar. One tween per scene, always cleaned up.
  const { phase, index, isPlaying } = state;
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const shouldRun = isPlaying && tabVisible;
  const shouldRunRef = useRef(shouldRun);
  shouldRunRef.current = shouldRun;

  useEffect(() => {
    const el = progressTarget.current;
    const setProgress = (p: number) => el?.style.setProperty("--scene-progress", p.toFixed(4));
    setProgress(0);
    if (phase !== "main") return;

    const isFinal = index === FINAL_INDEX;
    if (isFinal && !timings.loop) {
      setProgress(1);
      return;
    }
    const duration = isFinal
      ? timings.finalHeadlineHold * 2 + timings.sceneDuration
      : timings.sceneDuration + timings.transitionDuration * 0.5;

    const proxy = { p: 0 };
    const tween = gsap.to(proxy, {
      p: 1,
      duration,
      ease: "none",
      paused: !shouldRunRef.current,
      onUpdate: () => setProgress(proxy.p),
      onComplete: next,
    });
    tweenRef.current = tween;
    return () => {
      tween.kill();
      tweenRef.current = null;
    };
  }, [phase, index, next, timings]);

  // Pause / resume without resetting progress.
  useEffect(() => {
    tweenRef.current?.paused(!shouldRun);
  }, [shouldRun]);

  return useMemo(
    () => ({
      ...state,
      isFinal: state.index === FINAL_INDEX,
      goTo,
      next,
      previous,
      togglePlay,
      finishIntro,
      progressTarget,
    }),
    [state, goTo, next, previous, togglePlay, finishIntro],
  );
}
