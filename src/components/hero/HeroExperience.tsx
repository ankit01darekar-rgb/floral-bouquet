"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { siteContent, FINAL_INDEX } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";
import { useSceneController } from "@/hooks/useSceneController";
import IntroAnimation from "@/components/intro/IntroAnimation";
import FinalBouquetSection from "@/components/sections/FinalBouquetSection";
import HeroNavigation from "./HeroNavigation";
import HeroTypography from "./HeroTypography";
import HeroProgress from "./HeroProgress";
import SceneController from "./SceneController";
import Stamp from "./Stamp";
import CursorRing from "./CursorRing";
import LetterReveal from "./LetterReveal";

// WebGL only runs in the browser and is not needed for first paint.
const Experience = dynamic(() => import("@/components/three/Experience"), { ssr: false });

export interface AssetReport {
  image: boolean;
  model: boolean;
  petalTexture: boolean;
}

/**
 * The whole full-screen experience: backgrounds, the 3D canvas, and the HTML
 * layers (intro, navigation, typography, progress, closing section).
 */
export default function HeroExperience({ assets, content, previewIndex }: { assets: AssetReport[]; content: SiteContent; previewIndex?: number }) {
  const { slides, final, intro } = content;
  const controller = useSceneController(previewIndex);
  const { phase, index, isFinal } = controller;
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hint, setHint] = useState(false);
  const [openLetterIndex, setOpenLetterIndex] = useState<number | null>(null);
  const resumeAfterLetter = useRef(false);

  useEffect(() => {
    if (previewIndex !== undefined) controller.finishIntro();
  }, [previewIndex, controller]);

  useEffect(() => {
    if (previewIndex !== undefined && controller.phase === "main") controller.goTo(previewIndex);
  }, [previewIndex, controller]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const onBouquetHover = useCallback((hovering: boolean) => setHint(hovering), []);
  const openLetter = useCallback((letterIndex: number) => {
    resumeAfterLetter.current = controller.isPlaying;
    if (controller.isPlaying) controller.togglePlay();
    setOpenLetterIndex(letterIndex);
  }, [controller.isPlaying, controller.togglePlay]);
  const closeLetter = useCallback(() => {
    setOpenLetterIndex(null);
    if (resumeAfterLetter.current) controller.togglePlay();
    resumeAfterLetter.current = false;
  }, [controller.togglePlay]);
  useEffect(() => setHint(false), [index]);

  const inMain = phase === "main";
  const sceneKey = !inMain ? "intro" : isFinal ? "final" : String(index);
  const palette = !inMain ? intro : isFinal ? final : slides[index];
  const accent = "accentColor" in palette ? palette.accentColor : palette.textColor;

  const backgrounds = [
    { key: "intro", background: intro.background, glow: intro.backgroundGlow, effect: "none" },
    ...slides.map((s, i) => ({
      key: String(i),
      background: s.background,
      glow: s.backgroundGlow,
      effect: s.backgroundEffect,
    })),
    { key: "final", background: final.background, glow: final.backgroundGlow, effect: "mist" },
  ];

  return (
    <div
      id="top"
      className="stage"
      ref={controller.progressTarget}
      data-phase={phase}
      data-scene={sceneKey}
      style={
        {
          "--ui-color": palette.textColor,
          "--ui-accent": accent,
          "--intro-duration": `${content.timings.introDuration}s`,
          "--transition-duration": `${content.timings.transitionDuration}s`,
        } as React.CSSProperties
      }
    >
      <div className="stage__backgrounds" aria-hidden="true">
        {backgrounds.map((bg) => (
          <div
            key={bg.key}
            className="stage__bg"
            data-active={bg.key === sceneKey}
            data-effect={bg.effect}
            style={{ "--bg": bg.background, "--glow": bg.glow } as React.CSSProperties}
          />
        ))}
      </div>

      <div className="stage__ghost" aria-hidden="true">
        {slides.map((s, i) => (
          <span key={s.id} data-active={inMain && i === index} style={{ color: s.textColor }}>
            {s.ghostWord}
          </span>
        ))}
      </div>

      <main className="stage__content">
        <h1 className="visually-hidden">
          {siteContent.brand.name} — {siteContent.brand.tagline}
        </h1>
        <HeroTypography activeIndex={inMain && !isFinal ? index : -1} content={content} onOpenLetter={openLetter} />
        <FinalBouquetSection active={inMain && isFinal} content={content} />
      </main>

      <div className="stage__canvas" aria-hidden="true">
        <Experience
          phase={phase}
          index={index}
          previousIndex={controller.previousIndex}
          direction={controller.direction}
          assets={assets}
          reducedMotion={reducedMotion}
          eventSource={controller.progressTarget}
          onIntroDone={controller.finishIntro}
          onBouquetHover={onBouquetHover}
        />
      </div>

      <IntroAnimation phase={phase} onSkip={controller.finishIntro} content={content} />
      <HeroProgress
        visible={inMain}
        index={index}
        isPlaying={controller.isPlaying}
        onSelect={controller.goTo}
        onNext={controller.next}
        onPrevious={controller.previous}
        onTogglePlay={controller.togglePlay}
        content={content}
      />
      <Stamp index={index} visible={inMain} content={content} />
      <CursorRing hint={hint && inMain && index !== FINAL_INDEX} />
      <LetterReveal slide={openLetterIndex === null ? null : slides[openLetterIndex]} onClose={closeLetter} />
      {previewIndex === undefined && <SceneController controller={controller} />}
    </div>
  );
}
