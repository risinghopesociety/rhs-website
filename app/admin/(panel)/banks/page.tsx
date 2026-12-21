import { addBank, deleteBank, toggleBank } from "./actions";
import { Badge, Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, inputCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export const metadata = { title: "Bank accounts" };

export default async function BanksPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireModule("setup");
  const sp = await searchParams;
  const { data } = await (await createClient()).from("bank_accounts").select("*").order("sort_order").order("bank_name");
  return (
    <>
      <H1 sub="These appear on the public Donate page. Changes show within seconds.">Bank accounts</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="mb-8">
        <h2 className="text-xl font-bold">Add an account</h2>
        <form action={addBank} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div><Label htmlFor="bank_name">Bank</Label><input id="bank_name" name="bank_name" required className={inputCls} /></div>
          <div><Label htmlFor="account_title">Account title</Label><input id="account_title" name="account_title" required className={inputCls} /></div>
          <div><Label htmlFor="account_no">Account number</Label><input id="account_no" name="account_no" required dir="ltr" className={inputCls} /></div>
          <div><Label htmlFor="iban">IBAN (optional)</Label><input id="iban" name="iban" dir="ltr" className={inputCls} /></div>
          <div><Label htmlFor="branch">Branch (optional)</Label><input id="branch" name="branch" className={inputCls} /></div>
          <div className="self-end"><PBtn className={btnCls}>Add account</PBtn></div>
        </form>
      </Card>
      <Table head={["Bank", "Title", "Account no.", "Shown", ""]} empty={data?.length ? undefined : "No accounts yet."}>
        {(data ?? []).map((b) => (
          <tr key={b.id}>
            <Td className="font-medium">{b.bank_name}</Td><Td>{b.account_title}</Td>
            <Td className="break-all"><span className="min-w-0">{b.account_no}{b.iban && <span className="block text-muted">{b.iban}</span>}</span></Td>
            <Td><Badge value={b.is_active ? "Active" : "Closed"} /></Td>
            <Td>
              <div className="flex flex-wrap justify-end gap-2">
                <form action={toggleBank}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="to" value={b.is_active ? "0" : "1"} /><PBtn className={btn2Cls}>{b.is_active ? "Hide" : "Show"}</PBtn></form>
                <form action={deleteBank}><input type="hidden" name="id" value={b.id} /><PBtn className={btn2Cls}>Delete</PBtn></form>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
