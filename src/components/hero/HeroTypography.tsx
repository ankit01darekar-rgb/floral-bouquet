"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { siteContent } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";
import { hideLines, revealLines } from "@/lib/animations";

interface HeroTypographyProps {
  /** Index of the slide to show, or -1 for none (intro / closing section). */
  activeIndex: number;
  content: SiteContent;
  onOpenLetter: (index: number) => void;
}

/**
 * Editorial text for all six scenes. Every scene is real HTML that stays in the
 * document (selectable, crawlable); GSAP only moves the active one into view.
 */
export default function HeroTypography({ activeIndex, content, onOpenLetter }: HeroTypographyProps) {
  const { slides, ui, timings } = content;
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const articles = Array.from(el.querySelectorAll<HTMLElement>(".letter"));
    const enterDelay = first.current ? 0.35 : timings.transitionDuration * 0.42;
    first.current = false;

    const ctx = gsap.context(() => {
      articles.forEach((article, i) => {
        const lines = article.querySelectorAll(".line");
        const soft = article.querySelectorAll("[data-fade]");
        if (i === activeIndex) {
          gsap.set(article, { autoAlpha: 1 });
          revealLines(lines, { delay: enterDelay, stagger: timings.textStagger });
          gsap.fromTo(
            soft,
            { y: 16, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              delay: enterDelay + 0.3,
              stagger: timings.textStagger,
              ease: "power3.out",
              overwrite: true,
            },
          );
        } else {
          hideLines(lines);
          gsap.to(soft, { y: -10, autoAlpha: 0, duration: 0.35, ease: "power2.in", overwrite: true });
          gsap.set(article, { autoAlpha: 0, delay: 0.5 });
        }
      });
    }, el);

    // Deliberately not reverted on change: tweens use `overwrite`, so rapid
    // clicks continue from wherever the text currently is.
    return () => {
      ctx.kill();
    };
  }, [activeIndex, timings.textStagger, timings.transitionDuration]);

  return (
    <div className="letters" id="letters" ref={root}>
      {slides.map((slide, i) => {
        const active = i === activeIndex;
        return (
          <article
            key={slide.id}
            className="letter"
            data-active={active}
            aria-hidden={!active}
            style={
              {
                "--slide-text": slide.textColor,
                "--slide-accent": slide.accentColor,
              } as React.CSSProperties
            }
          >
            <div className="letter__main">
              <p className="letter__label eyebrow">
                <span className="line-mask">
                  <span className="line">
                    <span className="letter__number">
                      {ui.numberPrefix} {slide.number}
                    </span>
                    <span className="letter__rule" aria-hidden="true" />
                    <span>{slide.label}</span>
                  </span>
                </span>
              </p>

              <h2 className="letter__title display">
                {slide.title.split("\n").map((line) => (
                  <span className="line-mask" key={line}>
                    <span className="line">{line}</span>
                  </span>
                ))}{" "}
                <span className="line-mask line-mask--accent">
                  <em className="line display-accent">{slide.accent}</em>
                </span>
              </h2>

              <p className="letter__description" data-fade>
                {slide.description}
              </p>

              <button className="letter__cta" type="button" data-fade tabIndex={active ? 0 : -1} onClick={() => onOpenLetter(i)}>
                <span className="letter__cta-label eyebrow">{slide.cta}</span>
                <span className="arrow" aria-hidden="true" />
              </button>
            </div>

            <aside className="letter__details">
              {slide.details.map((detail) => (
                <div className="detail" key={detail.heading} data-fade>
                  <h3 className="detail__heading eyebrow">{detail.heading}</h3>
                  <p className={detail.italic ? "detail__text detail__text--italic" : "detail__text"}>
                    {detail.text}
                  </p>
                </div>
              ))}
            </aside>
          </article>
        );
      })}
    </div>
  );
}
