import Link from "next/link";
import { Badge, Flash, H1, btn2Cls, btnCls } from "@/components/admin/ui";
import { MODULES, requireStaff } from "@/lib/admin/auth";
import { listStaff, roleLabel } from "@/lib/admin/staff";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function UserList({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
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
      <H1 sub="Everyone who can sign in to this panel.">User list</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="mb-5"><Link href="/admin/users/new" className={`${btnCls} w-full sm:w-auto`}>Create user</Link></div>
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
            <p className="mt-2 text-sm"><strong>{roleLabel(u.role)}</strong>{u.phone && <> · <a href={`tel:${u.phone}`} className="underline" dir="ltr">{u.phone}</a></>} · Open cases: <strong>{open.get(u.id) ?? 0}</strong></p>
            <p className="mt-1 text-sm text-muted">{u.role === "super_admin" ? "All parts of the office" : u.modules.length ? u.modules.map((k) => MODULES.find((m) => m.key === k)?.label ?? k).join(" · ") : "Own assigned cases only"}</p>
            <Link href={`/admin/users/${u.id}`} className={`${btn2Cls} mt-3 w-full sm:w-auto`}>Edit</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
