import Link from "next/link";
import { notFound } from "next/navigation";
import { setUserActive, updateUser } from "../actions";
import { Badge, Card, Flash, H1, Label, btn2Cls, btnCls, inputCls } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PBtn } from "@/components/Busy";
import { MODULES, requireStaff } from "@/lib/admin/auth";
import { ROLES, listStaff } from "@/lib/admin/staff";

export default async function EditUser({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireStaff(["super_admin"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const u = (await listStaff())?.find((x) => x.id === id);
  if (!u) notFound();
  const self = u.id === me.id;
  return (
    <>
      <H1 sub={u.email}>{u.name}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="mb-4 flex items-center gap-3"><Badge value={u.active ? "Active" : "Switched off"} /><Link href="/admin/users" className="font-medium text-ink underline">← User list</Link></div>
      <Card className="max-w-2xl">
        <form action={updateUser} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={u.id} />
          <div><Label htmlFor="full_name">Full name</Label><input id="full_name" name="full_name" required minLength={2} defaultValue={u.name} className={inputCls} /></div>
          <div><Label htmlFor="phone">Phone</Label><input id="phone" name="phone" inputMode="tel" dir="ltr" defaultValue={u.phone} className={inputCls} /></div>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Role{self && " (you cannot change your own)"}</legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {ROLES.map((r) => (
                <label key={r.value} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-3 has-checked:border-ink has-checked:bg-wash-strong">
                  <input type="radio" name="role" value={r.value} required defaultChecked={r.value === "super_admin" ? u.role === "super_admin" : u.role !== "super_admin"} className="mt-1 size-5 shrink-0 accent-green" />
                  <span><span className="block font-semibold text-ink">{r.label}</span><span className="block text-sm text-muted">{r.help}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">The one job of this person</legend>
            <p className="text-sm text-muted">Choose one part. They see only it in their menu (plus the Dashboard and the cases assigned to them). One person, one job keeps the work simple. Not needed for a super admin.</p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-3 has-checked:border-ink has-checked:bg-wash-strong">
                <input type="radio" name="modules" value="" defaultChecked={u.modules.length === 0} className="mt-1 size-5 shrink-0 accent-green" />
                <span><span className="block font-semibold text-ink">Only verification of assigned cases</span><span className="block text-sm text-muted">No other part. They only see the cases you ask them to verify and write a field report (deserving or not).</span></span>
              </label>
              {MODULES.map((m) => (
                <label key={m.key} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-3 has-checked:border-ink has-checked:bg-wash-strong">
                  <input type="radio" name="modules" value={m.key} defaultChecked={u.modules.includes(m.key) || (m.key === "cashbook" && u.modules.includes("donations" as never))} className="mt-1 size-5 shrink-0 accent-green" />
                  <span><span className="block font-semibold text-ink">{m.label}</span><span className="block text-sm text-muted">{m.help}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sm:col-span-2"><Label htmlFor="new_password">New password (leave empty to keep the old one)</Label><input id="new_password" name="new_password" type="text" minLength={10} autoComplete="new-password" dir="ltr" className={inputCls} /></div>
          <div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Save</PBtn></div>
        </form>
      </Card>
      {!self && (
        <Card className="mt-6 max-w-2xl">
          <h2 className="text-xl font-bold">{u.active ? "Switch this account off" : "Switch this account on"}</h2>
          <p className="mt-1 text-muted">{u.active ? "The person can no longer sign in or open the panel. Their name stays on old cases." : "The person can sign in again."}</p>
          <form action={setUserActive} className="mt-4">
            <input type="hidden" name="id" value={u.id} /><input type="hidden" name="to" value={u.active ? "off" : "on"} />
            {u.active
              ? <ConfirmButton message={`Switch off ${u.name}?`} className={btn2Cls}>Switch off</ConfirmButton>
              : <PBtn className={btnCls}>Switch on</PBtn>}
          </form>
        </Card>
      )}
    </>
  );
}
