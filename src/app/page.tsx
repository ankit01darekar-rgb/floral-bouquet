import fs from "node:fs";
import path from "node:path";
import HeroExperience, { type AssetReport } from "@/components/hero/HeroExperience";
import { siteContent } from "@/data/siteContent";
import { applyEditableContent, readActiveContent } from "@/lib/activeContent";

export const dynamic = "force-dynamic";

/** True when a file referenced from siteContent really exists in /public. */
function inPublic(url?: string): boolean {
  if (!url || !url.startsWith("/")) return false;
  return fs.existsSync(path.join(process.cwd(), "public", url));
}

export default async function Page() {
  const active = await readActiveContent();
  const content = active ? applyEditableContent(active.content) : siteContent;
  // Checked on the server so the browser never requests a missing file:
  // a bouquet without a photo / model falls back to its procedural 3D stand-in.
  const assets: AssetReport[] = siteContent.slides.map((slide) => ({
    image: inPublic(slide.bouquetImage),
    model: inPublic(slide.bouquetModel),
    petalTexture: inPublic(slide.petalTexture),
  }));

  return <HeroExperience assets={assets} content={content} />;
}
