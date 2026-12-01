import { t, type Locale } from "@/lib/i18n";
import type { LegalContent } from "@/lib/content";
import { PageHeader } from "./PageHeader";

export function Legal({ lang, doc }: { lang: Locale; doc: LegalContent }) {
  return (
    <>
      <PageHeader title={t(doc.title, lang)} lead={t(doc.updated, lang)} />
      <article className="container-x max-w-3xl py-14 sm:py-20">
        <p className="text-lg text-ink">{t(doc.intro, lang)}</p>
        {doc.sections.map((s, i) => (
          <section key={i} className="mt-10">
            <h2 className="text-2xl font-semibold sm:text-3xl">{t(s.heading, lang)}</h2>
            {s.paragraphs?.map((p, j) => (
              <p key={j} className="mt-3">{t(p, lang)}</p>
            ))}
            {s.items && (
              <ul className="mt-3 list-disc space-y-2 ps-6 marker:text-gold">
                {s.items.map((it, j) => (
                  <li key={j}>{t(it, lang)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </>
  );
}
