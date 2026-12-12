import Link from "next/link";
import { notFound } from "next/navigation";
import { correctMember } from "./actions";
import { PhotoReplace } from "@/components/admin/PhotoReplace";
import { Card, Flash, H1, Label, StickyActions, btn2Cls, btnCls, inputCls } from "@/components/admin/ui";
import { PBtn } from "@/components/Busy";
import { requireModule, requireStaff } from "@/lib/admin/auth";
import { OPTIONS } from "@/lib/forms-i18n";
import { createClient } from "@/lib/supabase/server";

export default async function CorrectMemberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: m } = await (await createClient()).from("members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();

  const input = (name: string, label: string, props: React.ComponentProps<"input"> = {}) => (
    <div><Label htmlFor={name}>{label}</Label><input id={name} name={name} defaultValue={m[name] ?? ""} className={inputCls} {...props} /></div>
  );
  // Keeps whatever is stored today as a choice, even if it is not in the standard list.
  const select = (name: string, label: string, options: readonly { value: string }[]) => {
    const values = options.map((o) => o.value);
    const now: string = m[name] ?? "";
    return (
      <div><Label htmlFor={name}>{label}</Label>
        <select id={name} name={name} defaultValue={now} className={inputCls}>
          {!values.includes(now) && <option value={now}>{now || "—"}</option>}
          {values.map((v) => <option key={v}>{v}</option>)}
        </select></div>
    );
  };

  return (
    <>
      <Link href={`/admin/members/${id}`} className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Back to member</Link>
      <H1 sub={`${m.registration_no} · only a super admin can correct these details`}>Correct member details</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <form action={correctMember} className="max-w-3xl space-y-4">
        <input type="hidden" name="id" value={id} />
        <Card className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {input("full_name", "Full name", { required: true })}
          {input("father_name", "Father / husband name")}
          {input("cnic", "CNIC", { required: true, inputMode: "numeric", dir: "ltr", placeholder: "00000-0000000-0" })}
          {input("dob", "Date of birth", { type: "date" })}
          {select("gender", "Gender", OPTIONS.gender)}
          {input("profession", "Profession")}
          {input("mobile", "Mobile", { inputMode: "tel", dir: "ltr" })}
          {input("email", "Email", { type: "email", dir: "ltr" })}
          {select("province", "Province", OPTIONS.province)}
          {select("membership_type", "Membership type", OPTIONS.membership)}
          {input("registered_on", "Registration date", { type: "date", required: true })}
          <div className="sm:col-span-2"><Label htmlFor="address">Address</Label><textarea id="address" name="address" rows={3} defaultValue={m.address ?? ""} className={inputCls} /></div>
        </Card>
        <StickyActions><PBtn className={`${btnCls} flex-1 sm:flex-none`}>Save correction</PBtn><Link href={`/admin/members/${id}`} className={`${btn2Cls} flex-1 sm:flex-none`}>Cancel</Link></StickyActions>
      </form>
      <Card className="mt-6 max-w-3xl"><PhotoReplace id={id} /></Card>
    </>
  );
}
