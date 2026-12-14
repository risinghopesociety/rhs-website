import { createUser } from "../actions";
import { Card, Flash, H1, Label, btnCls, inputCls } from "@/components/admin/ui";
import { PBtn } from "@/components/Busy";
import { MODULES, requireStaff } from "@/lib/admin/auth";
import { ROLES } from "@/lib/admin/staff";

export default async function NewUser({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin"]);
  const sp = await searchParams;
  return (
    <>
      <H1 sub="The person can sign in at once with this email and password. Ask them to keep it private.">Create user</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="max-w-2xl">
        <form action={createUser} className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="full_name">Full name</Label><input id="full_name" name="full_name" required minLength={2} autoComplete="off" className={inputCls} /></div>
          <div><Label htmlFor="phone">Phone (shown to applicants on assigned cases)</Label><input id="phone" name="phone" inputMode="tel" dir="ltr" className={inputCls} /></div>
          <div><Label htmlFor="email">Email (used to sign in)</Label><input id="email" name="email" type="email" required autoComplete="off" dir="ltr" className={inputCls} /></div>
          <div><Label htmlFor="password">Password (at least 10 characters)</Label><input id="password" name="password" type="text" required minLength={10} autoComplete="new-password" dir="ltr" className={inputCls} /></div>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Role</legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {ROLES.map((r) => (
                <label key={r.value} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-3 has-checked:border-ink has-checked:bg-wash-strong">
                  <input type="radio" name="role" value={r.value} required defaultChecked={r.value === "viewer"} className="mt-1 size-5 accent-green" />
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
                <input type="radio" name="modules" value="" defaultChecked className="mt-1 size-5 accent-green" />
                <span><span className="block font-semibold text-ink">Only verification of assigned cases</span><span className="block text-sm text-muted">No other part. They only see the cases you ask them to verify and write a field report (deserving or not).</span></span>
              </label>
              {MODULES.map((m) => (
                <label key={m.key} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-3 has-checked:border-ink has-checked:bg-wash-strong">
                  <input type="radio" name="modules" value={m.key}  className="mt-1 size-5 accent-green" />
                  <span><span className="block font-semibold text-ink">{m.label}</span><span className="block text-sm text-muted">{m.help}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sm:col-span-2"><PBtn className={`${btnCls} w-full sm:w-auto`}>Create user</PBtn></div>
        </form>
      </Card>
    </>
  );
}
