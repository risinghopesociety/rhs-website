import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DownloadIcon3D as Download, ShieldCheckIcon3D as ShieldCheck } from "@/components/Icons3D";
import { PageHeader } from "@/components/PageHeader";
import { getAppVersion, getSite } from "@/lib/cms";
import { UI, isLocale, t, type Bi } from "@/lib/i18n";

export const revalidate = 300;

const b = (en: string, ur: string): Bi => ({ en, ur });
const L = {
  lead: b("Install the Rising Hope Society app on your Android phone.", "رائزنگ ہوپ سوسائٹی کی ایپ اپنے اینڈرائیڈ فون پر انسٹال کریں۔"),
  version: b("Version", "ورژن"),
  size: b("Size", "سائز"),
  released: b("Released", "جاری ہوئی"),
  soon: b("The Android app will be available here soon.", "اینڈرائیڈ ایپ جلد یہاں دستیاب ہو گی۔"),
  stepsTitle: b("How to install", "انسٹال کرنے کا طریقہ"),
  steps: [
    b("Tap the green Download button on this page.", "اس صفحے کا سبز ڈاؤن لوڈ بٹن دبائیں۔"),
    b("When the download finishes, tap the file in your notifications or open it from Downloads.", "ڈاؤن لوڈ مکمل ہو جائے تو نوٹیفکیشن سے فائل پر ٹیپ کریں یا ڈاؤن لوڈز میں سے کھولیں۔"),
    b("If Android says it blocks installs from this source, tap Settings, switch on “Allow from this source”, then go back.", "اگر اینڈرائیڈ اس ذریعے سے انسٹال روکے تو سیٹنگز دبائیں، “اس ذریعے سے اجازت دیں” آن کریں اور واپس آ جائیں۔"),
    b("Tap Install. If Google Play Protect shows a warning, choose “Install anyway”. The app is not from the Play Store.", "انسٹال دبائیں۔ اگر گوگل پلے پروٹیکٹ وارننگ دے تو “پھر بھی انسٹال کریں” چنیں۔ یہ ایپ پلے اسٹور سے نہیں ہے۔"),
    b("Open the app. When we update the website, the app updates itself. You do not need to download again.", "ایپ کھولیں۔ ویب سائٹ اپ ڈیٹ ہوتی ہے تو ایپ خود اپ ڈیٹ ہو جاتی ہے، دوبارہ ڈاؤن لوڈ کی ضرورت نہیں۔"),
  ],
  safeTitle: b("Download only from this website", "صرف اسی ویب سائٹ سے ڈاؤن لوڈ کریں"),
  safe: b("Do not install our app from links sent by strangers. If in doubt, message us on WhatsApp first.", "اجنبیوں کے بھیجے ہوئے لنکس سے ہماری ایپ انسٹال نہ کریں۔ شک ہو تو پہلے واٹس ایپ پر ہم سے پوچھ لیں۔"),
  iphoneTitle: b("iPhone", "آئی فون"),
  iphone: b("There is no iPhone app yet. Open this website in Safari, tap Share, then “Add to Home Screen”.", "آئی فون کی ایپ ابھی نہیں ہے۔ اس ویب سائٹ کو سفاری میں کھولیں، شیئر دبائیں، پھر “ہوم اسکرین میں شامل کریں” چنیں۔"),
  notes: b("What is new", "نیا کیا ہے"),
  download: UI.common.installApp,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t(UI.nav.app, lang) } : {};
}

export default async function AppPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [app, site] = await Promise.all([getAppVersion(), getSite()]);
  const url = app?.apk_url || site.androidApkUrl;
  const notes = app?.release_notes ? (lang === "ur" ? app.release_notes.ur || app.release_notes.en : app.release_notes.en || app.release_notes.ur) : "";
  const date = app ? new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-GB", { dateStyle: "long" }).format(new Date(app.created_at)) : "";

  return (
    <>
      <PageHeader title={t(UI.nav.app, lang)} lead={t(L.lead, lang)} />
      <section className="container-x grid gap-12 py-14 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="self-start rounded-[1.75rem] border border-line bg-surface card-gloss p-8">
          {url ? (
            <>
              <a href={url} download className="flex items-center justify-center gap-3 gloss rounded-xl bg-green px-8 py-5 text-lg font-semibold text-white hover:bg-green-deep">
                <Download className="size-6" aria-hidden />
                {t(L.download, lang)}
              </a>
              {app && (
                <dl className="mt-6 divide-y divide-line text-[0.95rem]">
                  <div className="flex justify-between py-2.5"><dt className="text-muted">{t(L.version, lang)}</dt><dd className="font-medium text-ink" dir="ltr">{app.version_name}</dd></div>
                  {app.size_bytes ? <div className="flex justify-between py-2.5"><dt className="text-muted">{t(L.size, lang)}</dt><dd className="font-medium text-ink" dir="ltr">{(Number(app.size_bytes) / 1024 / 1024).toFixed(1)} MB</dd></div> : null}
                  <div className="flex justify-between py-2.5"><dt className="text-muted">{t(L.released, lang)}</dt><dd className="font-medium text-ink">{date}</dd></div>
                </dl>
              )}
              {notes && (<div className="mt-6"><h2 className="text-xl font-semibold">{t(L.notes, lang)}</h2><p className="mt-2 whitespace-pre-line">{notes}</p></div>)}
            </>
          ) : (
            <p className="text-lg text-muted">{t(L.soon, lang)}</p>
          )}
        </div>

        <div>
          <h2 className="text-3xl font-semibold">{t(L.stepsTitle, lang)}</h2>
          <ol className="mt-6 space-y-5">
            {L.steps.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="mt-1 inline-flex size-9 shrink-0 items-center justify-center gloss rounded-xl bg-ink font-semibold text-white" aria-hidden>{i + 1}</span>
                <p className="pt-1">{t(s, lang)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex gap-4 rounded-[1.5rem] bg-green-wash p-6">
            <ShieldCheck className="mt-1 size-6 shrink-0 text-green-deep" aria-hidden />
            <div><h3 className="text-xl font-semibold">{t(L.safeTitle, lang)}</h3><p className="mt-1 text-ink-soft">{t(L.safe, lang)}</p></div>
          </div>
          <div className="mt-6">
            <h3 className="text-xl font-semibold">{t(L.iphoneTitle, lang)}</h3>
            <p className="mt-1">{t(L.iphone, lang)}</p>
          </div>
        </div>
      </section>
    </>
  );
}
