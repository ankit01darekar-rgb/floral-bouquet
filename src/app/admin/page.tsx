import AdminEditor from "./AdminEditor";
import { defaultEditableContent, readActiveContent } from "@/lib/activeContent";
import { siteContent } from "@/data/siteContent";
import type { AssetReport } from "@/components/hero/HeroExperience";
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const active = await readActiveContent();
  const inPublic = (url?: string) => Boolean(url?.startsWith("/") && fs.existsSync(path.join(process.cwd(), "public", url)));
  const assets: AssetReport[] = siteContent.slides.map((slide) => ({ image: inPublic(slide.bouquetImage), model: inPublic(slide.bouquetModel), petalTexture: inPublic(slide.petalTexture) }));
  return <AdminEditor defaults={defaultEditableContent()} active={active} assets={assets} />;
}
