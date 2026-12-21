import Link from "next/link";
import { deleteUser } from "./actions";
import { Badge, Flash, H1, btn2Cls } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { NewUserForm } from "@/components/admin/NewUserForm";
import { MODULES, requireStaff } from "@/lib/admin/auth";
import { listStaff, roleLabel } from "@/lib/admin/staff";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Users" };

export default async function Users({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireStaff(["super_admin"]);
  const sp = await searchParams;
  const users = await listStaff();

  // open cases per person
  const open = new Map<string, number>();
  const db = createAdminClient();
  if (db) {
    const { data } = await db.from("grant_requests").select("assigned_user").not("assigned_user", "is", null).neq("status", "Closed").limit(5000);
    for (const r of data ?? []) open.set(r.assigned_user, (open.get(r.assigned_user) ?? 0) + 1);
  }

  return (
    <>
      <H1 sub="Add a person who can sign in to this panel, and see everyone below.">Users</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <section className="mb-10 max-w-2xl">
        <h2 className="mb-3 !text-xl !font-semibold">Add user</h2>
        <p className="mb-3 text-sm text-muted">The person can sign in at once with this email and password. Ask them to keep it private.</p>
        <NewUserForm />
      </section>

      <h2 className="mb-3 !text-xl !font-semibold">User list <span className="font-normal text-muted">· {users?.length ?? 0}</span></h2>
      {users === null && <p className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">The service key is not set on the server, so the user list cannot be read.</p>}
      {users && !users.length && <p className="rounded-2xl border border-line bg-surface px-4 py-10 text-center text-muted">No users yet.</p>}
      <ul className="grid gap-3 xl:grid-cols-2">
        {(users ?? []).map((u) => (
          <li key={u.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-semibold text-ink">{u.name}{u.id === me.id && <span className="ms-2 text-sm font-normal text-muted">(you)</span>}</p>
                <p className="break-all text-sm text-muted" dir="ltr">{u.email}</p>
              </div>
              <Badge value={u.active ? "Active" : "Switched off"} />
            </div>
            <p className="mt-2 text-sm"><strong>{roleLabel(u.role)}</strong>{u.phone && <> · <a href={`tel:${u.phone}`} className="inline-block py-1.5 underline" dir="ltr">{u.phone}</a></>} · Open cases: <strong>{open.get(u.id) ?? 0}</strong></p>
            <p className="mt-1 text-sm text-muted">{u.role === "super_admin" ? "All parts of the office" : u.modules.length ? u.modules.map((k) => MODULES.find((m) => m.key === (k === "donations" ? "cashbook" : k))?.label ?? k).join(" · ") : "Verification of assigned cases only"}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Link href={`/admin/users/${u.id}/view`} className={`${btn2Cls} !px-2`}>View</Link>
              <Link href={`/admin/users/${u.id}`} className={`${btn2Cls} !px-2`}>Edit</Link>
              {u.id === me.id ? <span className={`${btn2Cls} !px-2 cursor-not-allowed opacity-40`} aria-disabled>Delete</span> : (
                <form action={deleteUser}>
                  <input type="hidden" name="id" value={u.id} />
                  <ConfirmButton message={`Delete ${u.name}? This cannot be undone.`} className={`${btn2Cls} w-full !px-2 !text-danger`}>Delete</ConfirmButton>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
