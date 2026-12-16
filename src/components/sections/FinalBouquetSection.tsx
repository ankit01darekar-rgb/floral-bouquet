"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { motion } from "framer-motion";
import { siteContent } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";
import { hideLines, revealLines } from "@/lib/animations";

/** Closing composition: centred headline(s), short copy and one CTA. */
export default function FinalBouquetSection({ active, content }: { active: boolean; content: SiteContent }) {
  const { final, timings } = content;
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const last = final.headlines.length - 1;

  // Step through the headlines while the section is on screen.
  useEffect(() => {
    if (!active) {
      setStep(0);
      return;
    }
    if (step >= last) return;
    const call = gsap.delayedCall(timings.finalHeadlineHold + (step === 0 ? timings.transitionDuration * 0.5 : 0), () =>
      setStep((s) => Math.min(last, s + 1)),
    );
    return () => {
      call.kill();
    };
  }, [active, step, last, timings.finalHeadlineHold, timings.transitionDuration]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const headings = Array.from(el.querySelectorAll<HTMLElement>(".closing__headline"));
    const ctx = gsap.context(() => {
      headings.forEach((h, i) => {
        const lines = h.querySelectorAll(".line");
        if (active && i === step) {
          revealLines(lines, {
            delay: step === 0 ? timings.transitionDuration * 0.5 : 0.35,
            stagger: 0.1,
          });
        } else {
          hideLines(lines);
        }
      });
    }, el);
    return () => ctx.kill();
  }, [active, step, timings.transitionDuration]);

  const showCta = active && step === last;

  return (
    <section
      className="closing"
      id="write"
      ref={root}
      data-active={active}
      aria-hidden={!active}
      style={
        {
          "--slide-text": final.textColor,
          "--slide-accent": final.accentColor,
        } as React.CSSProperties
      }
    >
      <div className="closing__headlines">
        {final.headlines.map((headline, i) => (
          <h2 className="closing__headline display" key={headline.title} aria-hidden={!(active && i === step)}>
            <span className="line-mask">
              <span className="line">{headline.title}</span>
            </span>
            <span className="line-mask line-mask--accent">
              <em className="line display-accent">{headline.accent}</em>
            </span>
          </h2>
        ))}
      </div>

      <motion.div
        className="closing__body"
        initial={false}
        animate={showCta ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
        transition={{ duration: 0.9, delay: showCta ? 0.7 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="closing__description">{final.description}</p>
        <a className="button" href={final.ctaHref} tabIndex={showCta ? 0 : -1}>
          <span className="button__dot" aria-hidden="true" />
          <span className="eyebrow">{final.cta}</span>
          <span className="arrow" aria-hidden="true" />
        </a>
      </motion.div>
    </section>
  );
}
