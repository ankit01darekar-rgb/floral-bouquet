"use client";

import { siteContent, FINAL_INDEX } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";

interface HeroProgressProps {
  visible: boolean;
  index: number;
  isPlaying: boolean;
  onSelect: (index: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onTogglePlay: () => void;
  content: SiteContent;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Slide counter, clickable progress segments, arrows and play / pause. */
export default function HeroProgress({
  visible,
  index,
  isPlaying,
  onSelect,
  onNext,
  onPrevious,
  onTogglePlay,
  content,
}: HeroProgressProps) {
  const { slides, ui } = content;
  const isFinal = index === FINAL_INDEX;

  return (
    <footer className="progress" data-visible={visible} data-final={isFinal}>
      <p className="progress__count" aria-live="polite">
        <span className="progress__prefix eyebrow">{ui.numberPrefix}</span>
        <span className="progress__current">
          {/* numbers roll like an odometer */}
          <span className="progress__roller" style={{ "--roll": Math.min(index, slides.length - 1) } as React.CSSProperties}>
            {slides.map((s) => (
              <span key={s.id}>{s.number}</span>
            ))}
          </span>
        </span>
        <span className="progress__total eyebrow">/ {pad(slides.length)}</span>
      </p>

      <div className="progress__controls">
        <button
          type="button"
          className="progress__arrow progress__arrow--prev"
          onClick={onPrevious}
          disabled={index === 0}
          aria-label={ui.previous}
        >
          <span className="arrow arrow--left" aria-hidden="true" />
        </button>

        <ol className="progress__segments">
          {slides.map((slide, i) => (
            <li key={slide.id}>
              <button
                type="button"
                className="progress__segment"
                data-state={i === index ? "active" : i < index ? "done" : "todo"}
                aria-label={`${ui.numberPrefix} ${slide.number} — ${slide.label}`}
                aria-current={i === index ? "step" : undefined}
                onClick={() => onSelect(i)}
              >
                <span className="progress__fill" />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="progress__segment progress__segment--final"
              data-state={isFinal ? "active" : "todo"}
              aria-label={content.final.cta}
              aria-current={isFinal ? "step" : undefined}
              onClick={() => onSelect(FINAL_INDEX)}
            >
              <span className="progress__fill" />
            </button>
          </li>
        </ol>

        <button
          type="button"
          className="progress__arrow progress__arrow--next"
          onClick={onNext}
          disabled={isFinal && !content.timings.loop}
          aria-label={ui.next}
        >
          <span className="arrow" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="progress__play"
          onClick={onTogglePlay}
          aria-label={isPlaying ? ui.pause : ui.play}
          aria-pressed={!isPlaying}
          data-playing={isPlaying}
        >
          <span className="progress__play-icon" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
