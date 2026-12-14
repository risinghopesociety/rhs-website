import { FacebookIcon, InstagramIcon, Mail, MessageCircle, PersonIcon, Phone, YoutubeIcon } from "@/components/icons";
import { optimize } from "@/lib/media";
import { t, type Bi, type Locale } from "@/lib/i18n";
import { waNumber } from "@/lib/thank";
import type { TeamMember } from "@/lib/types";

const L = {
  since: { en: "Since", ur: "منسلک از" } as Bi,
  area: { en: "Area", ur: "علاقہ" } as Bi,
  work: { en: "Profession", ur: "پیشہ / تعلیم" } as Bi,
  looks: { en: "Looks after", ur: "ذمہ داری" } as Bi,
  call: { en: "Call", ur: "کال" } as Bi,
  more: { en: "Read more", ur: "مزید پڑھیں" } as Bi,
  less: { en: "Show less", ur: "کم دکھائیں" } as Bi,
  mail: { en: "Email", ur: "ای میل" } as Bi,
};
const has = (b?: Bi | null, lang: Locale = "en") => Boolean(b && t(b, lang)?.trim());

/** "Arch card": the photo sits in an arch with a row of contact buttons resting on its lower edge,
    and the member's details are listed underneath. Plain links only, so it works with no script. */
export function TeamCard({ m, lang }: { m: TeamMember; lang: Locale }) {
  const name = t(m.name, lang);
  const wa = waNumber(m.whatsapp || m.phone);
  const chips: { href: string; label: string; Icon: typeof Phone; ext?: boolean }[] = [];
  if (m.phone && /^[+0-9 -]+$/.test(m.phone)) chips.push({ href: `tel:${m.phone.replace(/[^\d+]/g, "")}`, label: `${t(L.call, lang)} ${name}`, Icon: Phone });
  if (wa) chips.push({ href: `https://wa.me/${wa}`, label: `WhatsApp ${name}`, Icon: MessageCircle, ext: true });
  if (m.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) chips.push({ href: `mailto:${m.email}`, label: `${t(L.mail, lang)} ${name}`, Icon: Mail });
  if (m.facebook?.startsWith("https://")) chips.push({ href: m.facebook, label: `Facebook ${name}`, Icon: FacebookIcon, ext: true });
  if (m.instagram?.startsWith("https://")) chips.push({ href: m.instagram, label: `Instagram ${name}`, Icon: InstagramIcon, ext: true });
  if (m.youtube?.startsWith("https://")) chips.push({ href: m.youtube, label: `YouTube ${name}`, Icon: YoutubeIcon, ext: true });

  const facts: [Bi, string][] = [];
  if (m.since_year) facts.push([L.since, m.since_year]);
  if (has(m.city, lang)) facts.push([L.area, t(m.city!, lang)]);
  if (has(m.qualification, lang)) facts.push([L.work, t(m.qualification!, lang)]);

  return (
    <article className="card-flat flex h-full flex-col rounded-2xl border border-line bg-surface p-4 pb-5">
      <div className="relative mx-auto w-full max-w-64">
        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-t-[999px] rounded-b-2xl bg-wash-strong text-muted-soft">
          {m.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={optimize(m.photo_url, { w: 480, h: 600, crop: "fill" })} alt={name} loading="lazy" className="size-full object-cover" />
          ) : (
            <PersonIcon className="size-16" />
          )}
        </div>
        {m.since_year && <span className="absolute start-2 top-[14%] rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold text-green shadow-sm">{t(L.since, lang)} {m.since_year}</span>}
        {chips.length > 0 && (
          <ul className="absolute inset-x-0 -bottom-5 flex flex-wrap justify-center gap-1.5 px-1">
            {chips.map((c) => (
              <li key={c.href}>
                <a href={c.href} aria-label={c.label} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-green shadow-md transition hover:bg-green hover:text-white focus-visible:bg-green focus-visible:text-white">
                  <c.Icon className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={`text-center ${chips.length ? "mt-9" : "mt-5"}`}>
        <h2 className="!text-lg !font-semibold break-words">{name}</h2>
        <p className="text-sm font-medium text-green">{t(m.role_title, lang)}</p>
      </div>

      {m.bio && has(m.bio, lang) && (
        <details className="group mt-3 text-center text-sm text-muted">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="line-clamp-3 break-words group-open:hidden">{t(m.bio, lang)}</span>
            <span className="mt-1 inline-flex min-h-9 items-center font-semibold text-green group-open:hidden">{t(L.more, lang)}</span>
            <span className="hidden min-h-9 items-center font-semibold text-green group-open:inline-flex">{t(L.less, lang)}</span>
          </summary>
          <p className="mt-1 break-words whitespace-pre-line">{t(m.bio, lang)}</p>
        </details>
      )}

      {(facts.length > 0 || has(m.looks_after, lang)) && (
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {facts.filter(([k]) => k !== L.since).map(([k, v]) => (
            <div key={k.en} className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 text-muted-soft">{t(k, lang)}</dt>
              <dd className="text-end font-medium break-words text-ink">{v}</dd>
            </div>
          ))}
          {has(m.looks_after, lang) && (
            <div>
              <dt className="text-muted-soft">{t(L.looks, lang)}</dt>
              <dd className="mt-0.5 break-words text-ink">{t(m.looks_after!, lang)}</dd>
            </div>
          )}
        </dl>
      )}
    </article>
  );
}
