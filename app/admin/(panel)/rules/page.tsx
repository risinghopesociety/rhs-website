import { addRule, deleteRule } from "./actions";
import { Card, Flash, H1, Label, Table, Td, btn2Cls, btnCls, inputCls, rs } from "@/components/admin/ui";
import { WRITE_MEMBERS, can, requireStaff } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await requireStaff(["super_admin"]);
  const sp = await searchParams;
  const { data } = await (await createClient()).from("validation_rules").select("id, label, min_amount, days").order("min_amount");
  const writable = can(staff.role, WRITE_MEMBERS);

  return (
    <>
      <H1 sub="How long a membership lasts for each donation.">Donation rules</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="mb-8">
        <p className="text-ink-soft">A donation uses the rule with the <strong>highest minimum amount it reaches</strong>. Validity is counted from the donation date and is never made shorter. A donation below the smallest minimum does not extend membership.</p>
      </Card>
      {writable && (
        <Card className="mb-8">
          <h2 className="text-xl font-bold">Add a rule</h2>
          <form action={addRule} className="mt-4 grid gap-4 sm:grid-cols-4">
            <div><Label htmlFor="label">Name</Label><input id="label" name="label" placeholder="Silver" className={inputCls} /></div>
            <div><Label htmlFor="min_amount">Minimum amount (Rs.)</Label><input id="min_amount" name="min_amount" inputMode="numeric" required className={inputCls} /></div>
            <div><Label htmlFor="days">Valid for (days)</Label><input id="days" name="days" inputMode="numeric" required className={inputCls} /></div>
            <div className="self-end"><PBtn className={btnCls}>Add</PBtn></div>
          </form>
        </Card>
      )}
      <Table head={["Name", "Minimum amount", "Valid for", ""]} empty={data?.length ? undefined : "No rules yet. Until you add one, donations will not extend memberships."}>
        {(data ?? []).map((r) => (
          <tr key={r.id}>
            <Td>{r.label || "—"}</Td><Td>{rs(r.min_amount)}</Td><Td>{r.days} days</Td>
            <Td className="text-end">{writable && <form action={deleteRule}><input type="hidden" name="id" value={r.id} /><PBtn className={btn2Cls}>Delete</PBtn></form>}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
