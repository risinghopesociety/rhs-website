import { addDonation } from "./actions";
import { Flash, H1, Label, inputCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { MemberPicker } from "@/components/admin/MemberPicker";
import { VoucherDetail } from "@/components/admin/VoucherDetail";
import { VoucherShell } from "@/components/admin/VoucherShell";
import { nextVoucherNo } from "@/lib/vouchers";

export const metadata = { title: "Money In" };

export default async function DonationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; v?: string }> }) {
  await requireModule("donations");
  const sp = await searchParams;
  if (sp.v && /^[0-9a-f-]{36}$/i.test(sp.v)) return <VoucherDetail id={sp.v} ok={sp.ok} error={sp.error} />;
  const dbx = await createClient();
  const accounts = ((await dbx.from("fund_accounts").select("id, name, is_default").eq("is_active", true).order("is_default", { ascending: false }).order("name")).data ?? []) as { id: string; name: string }[];
  const no = await nextVoucherNo(dbx, "RV");
  const { data: balAll } = await dbx.rpc("account_balances");
  const mainCash = Number(((balAll ?? []) as { is_default: boolean; balance: number }[]).find((b) => b.is_default)?.balance ?? 0);
  const lastVoucher = (await dbx.from("vouchers").select("id").eq("kind", "receipt").eq("purpose", "donation").order("created_at", { ascending: false }).limit(1).maybeSingle()).data?.id ?? null;

  return (
    <>
      <H1 sub="Use this when money comes in: a donation or a member fee. A receipt is made for you.">Credit Voucher</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <VoucherShell title="Credit Voucher" subtitle="Money In · donation received" action={addDonation} voucherNo={no} date={todayKarachi()} maxDate={todayKarachi()}
        cashLabel="Cash in hand" cash={mainCash} openPrefix="RV" closeHref="/admin/cashbook" printHref={lastVoucher ? `/admin/cashbook/voucher/${lastVoucher}/pdf` : null} saveLabel="Save and issue receipt">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 sm:col-span-2 lg:col-span-3"><MemberPicker key={sp.ok} /></div>
          <div className="sm:col-span-2 lg:col-span-1"><Label htmlFor="donor_name">Not a member? Write the donor name</Label><input id="donor_name" name="donor_name" className={inputCls} /></div>
          <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          <div><Label htmlFor="method">How was it received?</Label><select id="method" name="method" defaultValue="Cash" className={inputCls}>{["Cash", "Bank", "JazzCash", "EasyPaisa", "Cheque", "Other"].map((m) => <option key={m}>{m}</option>)}</select></div>
          <details className="sm:col-span-2 lg:col-span-3"><summary className="min-h-11 cursor-pointer py-2 font-medium text-green">More details (not needed)</summary>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="reference">Slip or reference number</Label><input id="reference" name="reference" className={inputCls} /></div>
              <div><Label htmlFor="note">Note</Label><input id="note" name="note" className={inputCls} /></div>
            </div>
          </details>
        </div>
      </VoucherShell>
    </>
  );
}
