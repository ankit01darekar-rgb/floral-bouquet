import type { Metadata, Viewport } from "next";
import { siteContent } from "@/data/siteContent";

// Self-hosted fonts (no external requests).
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "@fontsource/dm-mono/400.css";
import "@fontsource/dm-mono/500.css";

import "@/styles/globals.css";
import "@/styles/typography.css";
import "@/styles/hero.css";
import "@/styles/components.css";
import "@/styles/animations.css";
import "@/styles/responsive.css";

export const metadata: Metadata = {
  title: siteContent.seo.title,
  description: siteContent.seo.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: siteContent.intro.background,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
