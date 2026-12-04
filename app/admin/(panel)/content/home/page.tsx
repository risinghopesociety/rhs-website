import { saveHome } from "./actions";
import { ImageField } from "@/components/admin/MediaFields";
import { Card, Flash, H1, Label, btnCls, inputCls } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { defaultHome, type HomeContent } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

const SLOTS = 6;

export default async function HomeEditor({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin", "editor"]);
  const sp = await searchParams;
  const { data } = await (await createClient()).from("site_content").select("data").eq("key", "home").maybeSingle();
  const h: HomeContent = { ...defaultHome, ...((data?.data as Partial<HomeContent>) ?? {}) };

  const pair = (id: string, label: string, v: { en: string; ur: string }, area = false) => {
    const Tag = area ? "textarea" : "input";
    const extra = area ? { rows: 4 } : {};
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor={`${id}_en`}>{label} (English)</Label><Tag id={`${id}_en`} name={`${id}_en`} defaultValue={v.en} className={inputCls} {...extra} /></div>
        <div><Label htmlFor={`${id}_ur`}>{label} (اردو)</Label><Tag id={`${id}_ur`} name={`${id}_ur`} defaultValue={v.ur} dir="rtl" lang="ur" className={inputCls} {...extra} /></div>
      </div>
    );
  };

  return (
    <>
      <H1 sub="The first page visitors see. Each text has an English and an Urdu version.">Home page</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <form action={saveHome} className="max-w-4xl space-y-6">
        <Card className="space-y-5">
          <h2 className="text-2xl font-semibold">Top of the page</h2>
          {pair("hero_title", "Main headline", h.hero.title)}
          {pair("hero_text", "Line under the headline", h.hero.text, true)}
        </Card>

        <Card className="space-y-6">
          <div><h2 className="text-2xl font-semibold">Photo slideshow</h2><p className="text-muted">Up to {SLOTS} slides. Leave the photo empty to skip a slide. Best with tall (portrait) photos.</p></div>
          {Array.from({ length: SLOTS }, (_, k) => {
            const i = k + 1;
            const s = h.slides[k];
            return (
              <fieldset key={i} className="space-y-4 rounded-2xl border border-line p-4">
                <legend className="px-2 font-semibold text-ink">Slide {i}</legend>
                <ImageField name={`slide${i}_image`} defaultValue={s?.image ?? ""} label={`Slide ${i} photo`} />
                {pair(`slide${i}_title`, "Title", s?.title ?? { en: "", ur: "" })}
                {pair(`slide${i}_caption`, "Caption", s?.caption ?? { en: "", ur: "" })}
              </fieldset>
            );
          })}
        </Card>

        <Card className="space-y-5">
          <h2 className="text-2xl font-semibold">“Our purpose” section</h2>
          {pair("purpose_heading", "Heading", h.purpose.heading)}
          {pair("purpose_text", "Text", h.purpose.text, true)}
          {pair("note_title", "Side note title", h.purpose.noteTitle)}
          {pair("note_text", "Side note text", h.purpose.noteText, true)}
        </Card>

        <Card className="space-y-5">
          <h2 className="text-2xl font-semibold">Closing banner</h2>
          {pair("closing_heading", "Heading", h.closing.heading)}
          {pair("closing_text", "Text", h.closing.text, true)}
        </Card>
        <PBtn className={btnCls}>Save home page</PBtn>
      </form>
    </>
  );
}
