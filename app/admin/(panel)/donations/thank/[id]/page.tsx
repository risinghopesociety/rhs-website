import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Flash, H1, btn2Cls, btnCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { isoDmy } from "@/lib/case-ledger";
import { getSite } from "@/lib/cms";
import { mailLink, thankText, waLink } from "@/lib/thank";
import { createClient } from "@/lib/supabase/server";

export default async function ThankYou({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireModule("donations");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const { data: d } = await db.from("charity_donations").select("id, member_id, donor_name, amount, donated_on, method").eq("id", id).maybeSingle();
  if (!d) notFound();
  const { data: m } = d.member_id ? await db.from("members").select("full_name, mobile, email, valid_upto").eq("id", d.member_id).maybeSingle() : { data: null };
  const site = await getSite();
  const name = m?.full_name ?? d.donor_name ?? "Donor";
  const text = thankText({ name, amount: Number(d.amount), method: d.method ?? "", date: isoDmy(d.donated_on), validUpto: m?.valid_upto ? isoDmy(m.valid_upto) : "", org: site.name.en, phone: site.phone });
  const wa = waLink(m?.mobile, text);
  const mail = mailLink(m?.email, `Thank you for your charity - ${site.name.en}`, text);

  return (
    <>
      <Link href="/admin/donations" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Charity entry</Link>
      <H1 sub={`${name} · Rs. ${Math.round(Number(d.amount)).toLocaleString("en-PK")}`}>Say thank you</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="max-w-2xl">
        <p className="text-sm text-muted">The message that will be sent:</p>
        <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-wash p-4 font-sans text-[0.95rem] text-ink">{text}</pre>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {wa
            ? <a href={wa} target="_blank" rel="noopener noreferrer" className={`${btnCls} w-full`}>Send on WhatsApp</a>
            : <p className="rounded-lg bg-wash px-3 py-3 text-sm text-muted sm:col-span-1">WhatsApp: this person has no usable mobile number.</p>}
          {mail
            ? <a href={mail} className={`${btn2Cls} w-full`}>Send by email</a>
            : <p className="rounded-lg bg-wash px-3 py-3 text-sm text-muted sm:col-span-1">Email: no email address on file.</p>}
          <a href={`/admin/donations/thank/${d.id}/letter`} target="_blank" rel="noopener noreferrer" className={`${btn2Cls} w-full`}>Thank-you letter (PDF)</a>
        </div>
        <p className="mt-4 text-sm text-muted">WhatsApp and your email app open with the message ready; press Send there (same as the old website).</p>
      </Card>
    </>
  );
}
