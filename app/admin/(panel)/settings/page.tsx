import { saveSite } from "./actions";
import { ImageField } from "@/components/admin/MediaFields";
import { Card, Flash, H1, Label, StickyActions, btnCls, inputCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { defaultSite, type SiteSettings } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireModule("setup");
  const sp = await searchParams;
  const { data } = await (await createClient()).from("site_content").select("data").eq("key", "site").maybeSingle();
  const site: SiteSettings = { ...defaultSite, ...((data?.data as Partial<SiteSettings>) ?? {}) };

  const pair = (id: string, label: string, en: string, ur: string) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor={`${id}_en`}>{label} (English)</Label><input id={`${id}_en`} name={`${id}_en`} defaultValue={en} className={inputCls} /></div>
      <div><Label htmlFor={`${id}_ur`}>{label} (اردو)</Label><input id={`${id}_ur`} name={`${id}_ur`} defaultValue={ur} dir="rtl" lang="ur" className={inputCls} /></div>
    </div>
  );

  return (
    <>
      <H1 sub="Name, contact details and the Android app link. Shown in the header, footer and Contact page.">Site settings</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <form action={saveSite} className="space-y-6">
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Organisation</h2>
          {pair("name", "Name", site.name.en, site.name.ur)}
          {pair("tagline", "Short line under the name", site.tagline.en, site.tagline.ur)}
          {pair("motto", "Motto", site.motto.en, site.motto.ur)}
          {pair("location", "Address", site.location.en, site.location.ur)}
          {pair("footer", "Footer text", site.footerBlurb.en, site.footerBlurb.ur)}
        </Card>
        <Card className="space-y-5">
          <h2 className="text-xl font-bold">Contact</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div><Label htmlFor="whatsapp">WhatsApp number</Label><input id="whatsapp" name="whatsapp" defaultValue={site.whatsapp} inputMode="numeric" dir="ltr" placeholder="923001234567" className={inputCls} /><p className="mt-1 text-sm text-muted">Country code first, digits only.</p></div>
            <div><Label htmlFor="phone">Phone</Label><input id="phone" name="phone" defaultValue={site.phone} dir="ltr" className={inputCls} /></div>
            <div><Label htmlFor="email">Email</Label><input id="email" name="email" type="email" defaultValue={site.email} dir="ltr" className={inputCls} /></div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {(["facebook", "instagram", "youtube"] as const).map((k) => (
              <div key={k}><Label htmlFor={k}>{{ facebook: "Facebook", instagram: "Instagram", youtube: "YouTube" }[k]} link</Label><input id={k} name={k} defaultValue={site[k]} dir="ltr" placeholder="https://…" className={inputCls} /></div>
            ))}
          </div>
        </Card>
        <Card className="space-y-3">
          <h2 className="text-xl font-bold">Android app</h2>
          <div><Label htmlFor="androidApkUrl">APK download link</Label><input id="androidApkUrl" name="androidApkUrl" defaultValue={site.androidApkUrl} dir="ltr" placeholder="https://…/rhs.apk" className={inputCls} />
            <p className="mt-1 text-sm text-muted">When this is filled, a “Download Android app” button appears in the footer. Leave empty to hide it.</p></div>
        </Card>
        <Card className="space-y-3">
          <h2 className="text-xl font-bold">Authorized signature</h2>
          <p className="text-muted">Printed on every membership card and charity statement. Use a photo or scan of the signature on a white background.</p>
          <ImageField name="signatureUrl" defaultValue={site.signatureUrl} label="Signature image" />
        </Card>
        <Card className="space-y-3">
          <h2 className="text-xl font-bold">Official stamp</h2>
          <p className="text-muted">Printed on every membership card and charity statement. Use a PNG with a transparent background. If you leave this empty, the default stamp is used.</p>
          <ImageField name="stampUrl" defaultValue={site.stampUrl} label="Stamp image" />
        </Card>
        <StickyActions><PBtn className={`${btnCls} flex-1 sm:flex-none`}>Save settings</PBtn></StickyActions>
      </form>
    </>
  );
}
