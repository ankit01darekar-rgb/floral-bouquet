"use client";

import { useState } from "react";
import styles from "./AdminEditor.module.css";
import panel from "./RealPreview.module.css";
import type { ActiveContent, EditableContent } from "@/lib/activeContent";
import HeroExperience, { type AssetReport } from "@/components/hero/HeroExperience";
import { siteContent } from "@/data/siteContent";

type Props = { defaults: EditableContent; active: ActiveContent | null; assets: AssetReport[] };
const localTime = (iso: string | null) => iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

export default function AdminEditor({ defaults, active, assets }: Props) {
  const [content, setContent] = useState(active?.content ?? defaults);
  const [endsAt, setEndsAt] = useState(localTime(active?.endsAt ?? null));
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState("");
  const slide = content.slides[selected];
  const edit = (patch: Partial<EditableContent["slides"][number]>) => setContent(c => ({ ...c, slides: c.slides.map((s, i) => i === selected ? { ...s, ...patch } : s) }));
  const detail = (index: number, key: "heading" | "text", value: string) => edit({ details: slide.details.map((d, i) => i === index ? { ...d, [key]: value } : d) });
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setStatus("Publishing…");
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, endsAt: new Date(endsAt).toISOString() }),
      });
      if (res.ok) {
        setStatus("Published — this copy is now live.");
        return;
      }
      const result = await res.json();
      setStatus(result.error ?? `Could not publish (HTTP ${res.status}).`);
    } catch {
      setStatus("Could not reach the server. Check your connection and try again.");
    }
  }
  const previewContent = { ...siteContent, brand: { ...siteContent.brand, ...content.brand }, slides: siteContent.slides.map((base, index) => ({ ...base, ...content.slides[index], full_letter_message: content.slides[index].full_letter_message.trim() || base.full_letter_message, details: base.details.map((detail, detailIndex) => ({ ...detail, ...content.slides[index].details[detailIndex] })) })), final: { ...siteContent.final, ...content.final } };
  return <><div className={panel.preview}><HeroExperience assets={assets} content={previewContent} previewIndex={selected} /><div className={panel.label}>LIVE WEBSITE PREVIEW <span>SCENE 0{selected + 1}</span></div></div><main className={`${styles.page} ${panel.editor}`}>
    <header className={styles.header}><a href="/">← View website</a><b>FLORAL LETTERS</b><span>/ ADMIN</span></header>
    <section className={styles.hero}><div><p>CONTENT STUDIO</p><h1>Write what they<br/><em>feel.</em></h1></div><span>Choose a letter, update its words, and set exactly when the message should disappear.</span></section>
    <form onSubmit={save}>
      <section className={styles.schedule}><div><p>LIVE WINDOW</p><h2>{active ? "A message is live" : "No scheduled message"}</h2><span>When the window ends, your original site copy returns automatically.</span></div><label><b>SHOW UNTIL</b><input type="datetime-local" required value={endsAt} onChange={e => setEndsAt(e.target.value)} /></label></section>
      <section className={styles.editor}>
        <aside><p>EDIT A LETTER</p>{content.slides.map((item, i) => <button type="button" onClick={() => setSelected(i)} className={selected === i ? styles.active : ""} key={i}><small>0{i + 1}</small>{item.label}<i>→</i></button>)}</aside>
        <div className={styles.canvas}><div className={styles.title}><div><p>LETTER 0{selected + 1}</p><h2>{slide.label || "Untitled letter"}</h2></div><small>EDITING</small></div>
          <div className={styles.grid}><Field label="LETTER LABEL" value={slide.label} onChange={v => edit({ label: v })}/><Field label="BUTTON TEXT" value={slide.cta} onChange={v => edit({ cta: v })}/><Field wide label="MAIN HEADING" hint="Use Enter for a new line" value={slide.title} multiline onChange={v => edit({ title: v })}/><Field label="ITALIC ACCENT" value={slide.accent} onChange={v => edit({ accent: v })}/><Field label="SHORT DESCRIPTION" value={slide.description} multiline onChange={v => edit({ description: v })}/><Field wide label="FULL LETTER MESSAGE" hint="Displayed inside the paper letter when the user clicks the letter button" value={slide.full_letter_message} multiline rows={7} onChange={v => edit({ full_letter_message: v })}/></div>
          <section className={styles.notes}><p>SIDE NOTES</p>{slide.details.map((d, i) => <div key={i}><small>0{i + 1}</small><Field label="HEADING" value={d.heading} onChange={v => detail(i, "heading", v)}/><Field label="TEXT" value={d.text} multiline onChange={v => detail(i, "text", v)}/></div>)}</section>
        </div>
      </section>
      <section className={styles.identity}><div><p>SITE IDENTITY</p><h2>The small print.</h2></div><Field label="BRAND NAME" value={content.brand.name} onChange={v => setContent(c => ({ ...c, brand: { ...c.brand, name: v } }))}/><Field label="TAGLINE" value={content.brand.tagline} onChange={v => setContent(c => ({ ...c, brand: { ...c.brand, tagline: v } }))}/></section>
      <section className={styles.identity}><div><p>FINAL SCREEN</p><h2>The last word.</h2></div><Field label="FIRST HEADLINE" value={content.final.headlines[0].title} onChange={v => setContent(c => ({ ...c, final:{...c.final,headlines:c.final.headlines.map((h,i)=>i===0?{...h,title:v}:h)} }))}/><Field label="FIRST ACCENT" value={content.final.headlines[0].accent} onChange={v => setContent(c => ({ ...c, final:{...c.final,headlines:c.final.headlines.map((h,i)=>i===0?{...h,accent:v}:h)} }))}/><Field label="SECOND HEADLINE" value={content.final.headlines[1].title} onChange={v => setContent(c => ({ ...c, final:{...c.final,headlines:c.final.headlines.map((h,i)=>i===1?{...h,title:v}:h)} }))}/><Field label="SECOND ACCENT" value={content.final.headlines[1].accent} onChange={v => setContent(c => ({ ...c, final:{...c.final,headlines:c.final.headlines.map((h,i)=>i===1?{...h,accent:v}:h)} }))}/><Field label="DESCRIPTION" multiline value={content.final.description} onChange={v => setContent(c => ({ ...c, final:{...c.final,description:v} }))}/><Field label="BUTTON TEXT" value={content.final.cta} onChange={v => setContent(c => ({ ...c, final:{...c.final,cta:v} }))}/></section>
      <footer className={styles.publish}><span>● LIVE COPY {endsAt ? `ENDS ${new Date(endsAt).toLocaleString()}` : "NEEDS AN END TIME"}</span><p aria-live="polite">{status}</p><button>Publish changes <b>→</b></button></footer>
    </form>
  </main></>;
}
function Field({ label, value, onChange, multiline = false, wide = false, hint, rows = 3 }: { label:string; value:string; onChange:(v:string)=>void; multiline?:boolean; wide?:boolean; hint?:string; rows?:number }) { return <label className={wide ? `${styles.field} ${styles.wide}` : styles.field}><span>{label}<i>{hint}</i></span>{multiline ? <textarea rows={rows} value={value} onChange={e => onChange(e.target.value)}/> : <input value={value} onChange={e => onChange(e.target.value)}/>}</label>; }

