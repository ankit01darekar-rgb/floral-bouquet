import "server-only";
import { get, put } from "@vercel/blob";
import fs from "node:fs/promises";
import path from "node:path";
import { siteContent } from "@/data/siteContent";

export type EditableContent = {
  brand: { name: string; tagline: string };
  slides: {
    label: string;
    title: string;
    accent: string;
    description: string;
    cta: string;
    full_letter_message: string;
    details: { heading: string; text: string }[];
  }[];
  final: {
    headlines: { title: string; accent: string }[];
    description: string;
    cta: string;
  };
};

export type ActiveContent = { content: EditableContent; endsAt: string | null };

const storagePath = path.join(process.cwd(), "data", "active-content.json");
const blobPath = "site/active-content.json";

function isBlobConfigured() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN),
  );
}

export function defaultEditableContent(): EditableContent {
  return {
    brand: { ...siteContent.brand },
    slides: siteContent.slides.map((slide) => ({
      label: slide.label,
      title: slide.title,
      accent: slide.accent,
      description: slide.description,
      cta: slide.cta,
      full_letter_message: slide.full_letter_message,
      details: slide.details.map(({ heading, text }) => ({ heading, text })),
    })),
    final: {
      headlines: siteContent.final.headlines.map(({ title, accent }) => ({ title, accent })),
      description: siteContent.final.description,
      cta: siteContent.final.cta,
    },
  };
}

export async function readActiveContent(): Promise<ActiveContent | null> {
  if (isBlobConfigured()) {
    const blob = await get(blobPath, { access: "private", useCache: false });
    if (!blob || blob.statusCode !== 200 || !blob.stream) return null;
    return parseActiveContent(await new Response(blob.stream).text());
  }

  if (process.env.VERCEL) {
    throw new Error("Vercel Blob is not configured. Connect a Blob store to this project.");
  }

  try {
    return parseActiveContent(await fs.readFile(storagePath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function parseActiveContent(raw: string): ActiveContent | null {
  const saved = JSON.parse(raw) as ActiveContent;
  if (!saved.endsAt || Number.isNaN(Date.parse(saved.endsAt)) || Date.parse(saved.endsAt) <= Date.now()) {
    return null;
  }
  // Older saved campaigns predate full_letter_message. Fill it from the
  // editorial defaults so opening a letter is always a complete experience.
  return {
    ...saved,
    content: {
      ...saved.content,
      slides: saved.content.slides.map((slide, index) => ({
        ...slide,
        full_letter_message: slide.full_letter_message?.trim() || siteContent.slides[index]?.full_letter_message || "",
      })),
    },
  };
}

export async function saveActiveContent(active: ActiveContent): Promise<void> {
  if (isBlobConfigured()) {
    await put(blobPath, JSON.stringify(active), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    return;
  }

  if (process.env.VERCEL) {
    throw new Error("Vercel Blob is not configured. Connect a Blob store to this project.");
  }

  await fs.mkdir(path.dirname(storagePath), { recursive: true });
  await fs.writeFile(storagePath, JSON.stringify(active, null, 2), "utf8");
}

/** Adds only copy changes; artwork, colours and animation settings stay fixed. */
export function applyEditableContent(editable: EditableContent) {
  return {
    ...siteContent,
    brand: { ...siteContent.brand, ...editable.brand },
    slides: siteContent.slides.map((slide, index) => {
      const copy = editable.slides[index];
      if (!copy) return slide;
      return {
        ...slide,
        label: copy.label,
        title: copy.title,
        accent: copy.accent,
        description: copy.description,
        cta: copy.cta,
        full_letter_message: copy.full_letter_message?.trim() || slide.full_letter_message,
        details: slide.details.map((detail, detailIndex) => ({
          ...detail,
          heading: copy.details[detailIndex]?.heading ?? detail.heading,
          text: copy.details[detailIndex]?.text ?? detail.text,
        })),
      };
    }),
    final: {
      ...siteContent.final,
      headlines: siteContent.final.headlines.map((headline, index) => ({
        ...headline,
        title: editable.final.headlines[index]?.title ?? headline.title,
        accent: editable.final.headlines[index]?.accent ?? headline.accent,
      })),
      description: editable.final.description,
      cta: editable.final.cta,
    },
  };
}
