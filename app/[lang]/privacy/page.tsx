import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Legal } from "@/components/Legal";
import { getPrivacy } from "@/lib/cms";
import { isLocale, t } from "@/lib/i18n";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: t((await getPrivacy()).title, lang) } : {};
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Legal lang={lang} doc={await getPrivacy()} />;
}
