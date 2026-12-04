import { WhatsappIcon3D as MessageCircle } from "@/components/Icons3D";
import { UI, t, type Locale } from "@/lib/i18n";

export function WhatsAppFloat({ lang, number }: { lang: Locale; number: string }) {
  if (!number) return null;
  const text = encodeURIComponent("Assalam-u-Alaikum, I want to know about Rising Hope Society.");
  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t(UI.common.whatsapp, lang)}
      className="fixed bottom-5 end-5 z-30 inline-flex size-14 items-center justify-center rounded-full bg-[#1fa855] text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
    >
      <MessageCircle className="size-7" aria-hidden />
    </a>
  );
}
