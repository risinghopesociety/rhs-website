import { notFound, redirect } from "next/navigation";
import { SCREEN } from "@/components/admin/VoucherDetail";
import { getStaff, hasModule } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";

/** Old link to a voucher: it opens on the screen where that kind of voucher is entered. */
export default async function VoucherPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const staff = await getStaff();
  if (!staff?.role || !(hasModule(staff as never, "cashbook") || hasModule(staff as never, "donations"))) redirect("/admin?e=forbidden");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await (await createClient()).from("vouchers").select("kind").eq("id", id).maybeSingle();
  if (!data) notFound();
  const extra = (sp.ok ? `&ok=${encodeURIComponent(sp.ok)}` : "") + (sp.error ? `&error=${encodeURIComponent(sp.error)}` : "");
  redirect(`${SCREEN[data.kind as keyof typeof SCREEN]}?v=${id}${extra}`);
}
