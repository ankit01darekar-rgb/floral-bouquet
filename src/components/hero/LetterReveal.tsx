"use client";

import { useEffect, useRef } from "react";
import type { Slide } from "@/data/siteContent";

type Props = { slide: Slide | null; onClose: () => void };

/** A tactile stationery layer, deliberately kept in the DOM for its exit motion. */
export default function LetterReveal({ slide, onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const isOpen = Boolean(slide);

  useEffect(() => {
    if (!isOpen) return;
    closeButton.current?.focus();
    const preventSceneKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", " "].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("keydown", preventSceneKeys, true);
    return () => window.removeEventListener("keydown", preventSceneKeys, true);
  }, [isOpen, onClose]);

  const cardRead = slide?.details.find((detail) => /card reads/i.test(detail.heading))?.text;
  return (
    <div className="letter-reveal" data-open={isOpen} aria-hidden={!isOpen} onWheel={(event) => event.stopPropagation()}>
      <button className="letter-reveal__backdrop" aria-label="Close letter" tabIndex={isOpen ? 0 : -1} onClick={onClose} />
      {slide && (
        <section className="paper-letter" role="dialog" aria-modal="true" aria-labelledby="paper-letter-title">
          <div className="paper-letter__envelope" aria-hidden="true">
            <div className="paper-letter__liner" />
            <div className="paper-letter__flap" />
            <div className="paper-letter__front" />
          </div>
          <div className="paper-letter__seal" aria-hidden="true">✦</div>
          <article className="paper-letter__sheet">
            <header className="paper-letter__header">
              <p>{slide.number} — {slide.label}</p>
              <button ref={closeButton} type="button" onClick={onClose} aria-label="Close letter">×</button>
            </header>
            <div className="paper-letter__body">
              <h2 id="paper-letter-title" className="visually-hidden">{slide.label}</h2>
              <p>{slide.full_letter_message}</p>
            </div>
            <footer className="paper-letter__footer">
              <span>{cardRead || "With all my heart."}</span>
              <button type="button" onClick={onClose}>Close Letter</button>
            </footer>
          </article>
        </section>
      )}
    </div>
  );
}
