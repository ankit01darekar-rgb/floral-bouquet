"use client";

import { siteContent } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";
import type { Phase } from "@/hooks/useSceneController";

interface IntroAnimationProps {
  phase: Phase;
  onSkip: () => void;
  content: SiteContent;
}

/**
 * HTML layer of the opening: wordmark, tagline and the centre reticle.
 * The petals and the rose themselves are 3D (see three/FlowerParticles).
 */
export default function IntroAnimation({ phase, onSkip, content }: IntroAnimationProps) {
  const { brand, ui } = content;
  const done = phase !== "intro";

  return (
    <div className="intro" data-done={done} aria-hidden={done}>
      <span className="intro__reticle" aria-hidden="true" />
      <div className="intro__lockup">
        <p className="intro__wordmark wordmark">{brand.name}</p>
        <p className="intro__tagline eyebrow">
          <span>{brand.tagline}</span>
          <span className="intro__counter">{brand.introCounter}</span>
        </p>
      </div>
      <button type="button" className="intro__skip eyebrow" onClick={onSkip} tabIndex={done ? -1 : 0}>
        {ui.skipIntro}
      </button>
    </div>
  );
}
