"use client";

import { siteContent } from "@/data/siteContent";
import type { SiteContent } from "@/data/siteContent";

/** Rotating postage-style stamp in the corner. Turns a little with every scene. */
export default function Stamp({ index, visible, content }: { index: number; visible: boolean; content: SiteContent }) {
  const { ui } = content;
  return (
    <div className="stamp" data-visible={visible} style={{ "--turn": index } as React.CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="stamp__svg">
        <rect x="6" y="6" width="108" height="108" fill="none" stroke="currentColor" strokeWidth="1" />
        <defs>
          <path id="stamp-circle" d="M60,60 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
        </defs>
        <text className="stamp__text">
          <textPath href="#stamp-circle" startOffset="0">
            {ui.stampText}
          </textPath>
        </text>
        <g stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round">
          <path d="M60 48 v22" />
          <path d="M60 58 c-6 -8 -12 -8 -15 -6 c3 6 9 8 15 6" />
          <path d="M60 58 c6 -8 12 -8 15 -6 c-3 6 -9 8 -15 6" />
          <path d="M52 72 h16" />
        </g>
      </svg>
    </div>
  );
}
