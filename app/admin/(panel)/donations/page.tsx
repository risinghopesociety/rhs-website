import { addDonation } from "./actions";
import { Flash, H1, Label, inputCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { MemberPicker } from "@/components/admin/MemberPicker";
import { VoucherDetail } from "@/components/admin/VoucherDetail";
import { VoucherShell } from "@/components/admin/VoucherShell";
import { nextVoucherNo } from "@/lib/vouchers";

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
      <H1 sub="Charity Fund Received. Every donation issues a receipt voucher and adds an entry to the cash book.">Credit Voucher</H1>
      <Flash ok={sp.ok} error={sp.error} />

      <VoucherShell title="Credit Voucher" subtitle="Charity Fund Received" action={addDonation} voucherNo={no} date={todayKarachi()} maxDate={todayKarachi()}
        cashLabel="Cash in hand" cash={mainCash} openPrefix="RV" closeHref="/admin/cashbook" printHref={lastVoucher ? `/admin/cashbook/voucher/${lastVoucher}/pdf` : null} saveLabel="Save and issue receipt">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 sm:col-span-2 lg:col-span-3"><MemberPicker key={sp.ok} /></div>
          <div><Label htmlFor="donor_name">Donor name (non-member only)</Label><input id="donor_name" name="donor_name" className={inputCls} /></div>
          <div><Label htmlFor="amount">Amount (Rs.)</Label><input id="amount" name="amount" inputMode="numeric" required className={inputCls} /></div>
          <div><Label htmlFor="method">Method</Label><input id="method" name="method" placeholder="Bank, Cash, JazzCash…" className={inputCls} /></div>
          {accounts.length > 1 && <div><Label htmlFor="account">Received in</Label><select id="account" name="account" className={inputCls}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
          <div><Label htmlFor="reference">Reference / slip no.</Label><input id="reference" name="reference" className={inputCls} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><Label htmlFor="note">Narration</Label><input id="note" name="note" className={inputCls} /></div>
        </div>
        <p className="text-sm text-muted">After saving a member&apos;s donation you can send the thank-you message on WhatsApp or email, or print the letter.</p>
      </VoucherShell>
    </>
  );
}
