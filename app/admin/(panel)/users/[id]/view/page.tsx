import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, H1, btn2Cls, btnCls, dmy } from "@/components/admin/ui";
import { MODULES, requireStaff } from "@/lib/admin/auth";
import { listStaff, roleLabel } from "@/lib/admin/staff";
import { createAdminClient } from "@/lib/supabase/admin";

/** Read-only look at one staff account. */
export default async function ViewUser({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff(["super_admin"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const u = (await listStaff())?.find((x) => x.id === id);
  if (!u) notFound();
  const db = createAdminClient();
  const { data: cases } = db ? await db.from("grant_requests").select("verification_status, status").eq("assigned_user", id).limit(2000) : { data: [] };
  const all = cases ?? [];
  const waiting = all.filter((c) => !c.verification_status).length;
  const part = u.role === "super_admin" ? "All parts of the office" : u.modules.length ? u.modules.map((k) => MODULES.find((m) => m.key === (k === "donations" ? "cashbook" : k))?.label ?? k).join(" · ") : "Verification of assigned cases only";
  const fact = (l: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0"><dt className="shrink-0 text-muted">{l}</dt><dd className="min-w-0 break-words text-end font-medium text-ink">{v || "—"}</dd></div>
  );
  return (
    <>
      <Link href="/admin/users" className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← Users</Link>
      <H1 sub={u.email}>{u.name}</H1>
      <Card className="max-w-2xl">
        <dl>
          {fact("Status", <Badge value={u.active ? "Active" : "Switched off"} />)}
          {fact("Role", roleLabel(u.role))}
          {fact("Work", part)}
          {fact("Phone", u.phone ? <a href={`tel:${u.phone}`} dir="ltr" className="underline">{u.phone}</a> : "")}
          {fact("Email", <span dir="ltr" className="break-all">{u.email}</span>)}
          {fact("Account created", dmy(u.createdAt))}
          {fact("Cases given to them", all.length)}
          {fact("Waiting for their report", waiting)}
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <Link href={`/admin/users/${u.id}`} className={btnCls}>Edit</Link>
          <Link href="/admin/users" className={btn2Cls}>Back to list</Link>
        </div>
      </Card>
    </>
  );
}
