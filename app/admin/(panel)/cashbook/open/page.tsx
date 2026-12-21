import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, H1, Label, btn2Cls, btnCls, dmy, inputCls, rs } from "@/components/admin/ui";
import { PBtn } from "@/components/Busy";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Old vouchers" };

const KINDS = {
  PV: { kind: "payment", title: "Debit Voucher", back: "/admin/cashbook/issue" },
  RV: { kind: "receipt", title: "Credit Voucher", back: "/admin/donations" },
  TV: { kind: "transfer", title: "Journal Voucher", back: "/admin/cashbook/transfer" },
} as const;
const iso = /^\d{4}-\d{2}-\d{2}$/;

/** "Open": the saved vouchers of one kind in a list (like the Search window of an accounts program). Pick one to see, edit or remove it. */
export default async function OpenVoucher({ searchParams }: { searchParams: Promise<{ prefix?: string; no?: string; from?: string; to?: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) redirect("/admin?e=forbidden");
  const sp = await searchParams;
  const prefix = (sp.prefix === "RV" || sp.prefix === "TV" ? sp.prefix : "PV") as keyof typeof KINDS;
  const k = KINDS[prefix];
  const today = todayKarachi();
  const d = new Date(today + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - 90);
  const from = sp.from && iso.test(sp.from) ? sp.from : d.toISOString().slice(0, 10);
  const to = sp.to && iso.test(sp.to) ? sp.to : today;
  const no = (sp.no ?? "").replace(/[^0-9A-Za-z-]/g, "").slice(0, 12);

  const db = await createClient();
  let q = db.from("vouchers").select("id, voucher_no, voucher_date, amount, party, details, status").eq("kind", k.kind).gte("voucher_date", from).lte("voucher_date", to)
    .order("voucher_date", { ascending: false }).order("voucher_no", { ascending: false }).limit(200);
  if (no) q = q.ilike("voucher_no", `%${no.replace(/^0+/, "")}%`);
  const { data } = await q;
  const list = data ?? [];

  return (
    <>
      <Link href={k.back} className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← {k.title}</Link>
      <H1 sub="Pick a voucher to see it. There you can print, edit or remove it.">Open {k.title}</H1>
      <form className="card-flat mb-5 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-4 sm:items-end">
        <input type="hidden" name="prefix" value={prefix} />
        <div><Label htmlFor="no">Voucher no.</Label><input id="no" name="no" defaultValue={no} inputMode="numeric" placeholder={`${prefix}-000001 or 1`} className={inputCls} dir="ltr" /></div>
        <div><Label htmlFor="from">From</Label><input id="from" name="from" type="date" defaultValue={from} max={today} className={inputCls} /></div>
        <div><Label htmlFor="to">To</Label><input id="to" name="to" type="date" defaultValue={to} max={today} className={inputCls} /></div>
        <PBtn className={btnCls}>Refresh</PBtn>
      </form>
      {list.length === 0 ? <p className="rounded-2xl border border-line bg-surface px-4 py-4 font-medium text-ink">No voucher found in these dates. Change the dates above.</p> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.map((v) => (
            <li key={v.id}>
              <Link href={`${k.back}?v=${v.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-wash">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink" dir="ltr">{v.voucher_no}</span>
                  <span className="block truncate text-sm text-muted">{dmy(v.voucher_date)}{v.party && <> · {v.party}</>}{v.details && <> · {v.details}</>}</span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block font-semibold text-ink">{rs(v.amount)}</span>
                  {v.status === "Cancelled" && <Badge value="Cancelled" />}
                </span>
                <span className={`${btn2Cls} max-sm:!hidden shrink-0`}>Select</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {list.length === 200 && <p className="mt-3 text-sm text-muted">Showing the latest 200. Narrow the dates to see older ones.</p>}
    </>
  );
}
