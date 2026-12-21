import { NextResponse } from "next/server";
import { defaultEditableContent, readActiveContent, saveActiveContent, type ActiveContent, type EditableContent } from "@/lib/activeContent";

export const dynamic = "force-dynamic";

function isEditableContent(value: unknown): value is EditableContent {
  const candidate = value as EditableContent | null;
  return Boolean(
    candidate &&
      typeof candidate.brand?.name === "string" &&
      typeof candidate.brand?.tagline === "string" &&
      Array.isArray(candidate.slides) &&
      candidate.slides.length === 6 &&
      candidate.slides.every((slide) =>
        typeof slide.label === "string" &&
        typeof slide.title === "string" &&
        typeof slide.accent === "string" &&
        typeof slide.description === "string" &&
        typeof slide.cta === "string" &&
        typeof slide.full_letter_message === "string" &&
        Array.isArray(slide.details),
      ) &&
      Array.isArray(candidate.final?.headlines) &&
      typeof candidate.final?.description === "string" &&
      typeof candidate.final?.cta === "string",
  );
}

export async function GET() {
  const active = await readActiveContent();
  return NextResponse.json({ active, defaults: defaultEditableContent() });
}

export async function POST(request: Request) {
  const body = (await request.json()) as ActiveContent;
  const endTime = Date.parse(body.endsAt ?? "");
  if (!isEditableContent(body.content) || Number.isNaN(endTime) || endTime <= Date.now()) {
    return NextResponse.json({ error: "Please enter valid content and a future end time." }, { status: 400 });
  }
  try {
    await saveActiveContent({ content: body.content, endsAt: new Date(endTime).toISOString() });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to publish active content.", error);
    return NextResponse.json(
      { error: "Publishing failed. Check the Vercel Blob connection and deployment logs." },
      { status: 500 },
    );
  }
}
