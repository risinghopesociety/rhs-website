"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireModule, requireStaff } from "@/lib/admin/auth";
import { caseAccess } from "@/lib/admin/case-access";
import { ENTITIES, buildPayload } from "@/lib/admin/entities";
import { audit, flash, logCase } from "@/lib/admin/util";
import { todayKarachi } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const idOf = (fd: FormData) => z.string().uuid().safeParse(fd.get("id"));

const cost = z.object({
  kind: z.enum(["cost", "refund"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  details: z.string().trim().min(2).max(200),
  amount: z.coerce.number().positive().max(1_000_000_000),
});

/** One line in the case cost ledger. The database also writes the cash book entry in the same transaction. */
export async function addCaseCost(fd: FormData) {
  const staff = await requireStaff();
  const id = idOf(fd);
  if (!id.success) flash("/admin", "error", "Bad request.");
  if ((await caseAccess(staff, id.data))?.owner !== false) flash("/admin", "error", "Only the person who manages charity help can add costs.");
  const back = `/admin/help/${id.data}`;
  const p = cost.safeParse(Object.fromEntries(["kind", "date", "details", "amount"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) flash(back, "error", "Choose cost or refund, then enter a date, the details (at least 2 letters) and an amount above zero.");
  const v = p.data;
  if (v.date > todayKarachi()) flash(back, "error", "The date cannot be in the future.");

  const { error } = await (await createClient()).rpc("post_case_cost", {
    p_grant: id.data, p_date: v.date, p_details: v.details,
    p_debit: v.kind === "cost" ? v.amount : 0, p_credit: v.kind === "refund" ? v.amount : 0,
  });
  if (error) {
    const m = error.message ?? "";
    flash(back, "error", /under process/i.test(m) ? "Costs can only be added while the case is under process." : /not allowed/i.test(m) ? "You do not have permission." : /post_case_cost|does not exist|schema cache/i.test(m) ? "Run migration 0010 in Supabase first." : "Could not save the entry.");
  }
  await audit(staff.id, v.kind, "case_costs", id.data, { amount: v.amount });
  await logCase(id.data, staff, v.kind, `Rs. ${v.amount.toLocaleString("en-PK")} · ${v.details}`);
  revalidatePath(back);
  revalidatePath("/admin/cashbook");
  flash(back, "ok", v.kind === "cost" ? "Cost added. It is also in the cash book as money out." : "Refund added. It is also in the cash book as money in.");
}

const PROJECT_FIELDS = ENTITIES.work.fields.filter((f) => ["title", "summary", "detail", "location", "youtube_id", "media"].includes(f.name));

/** Puts a finished case on the Our Work page (or takes it off), with its photos, videos and the two switches. */
export async function saveProject(fd: FormData) {
  const staff = await requireModule("help");
  const id = idOf(fd);
  if (!id.success) flash("/admin/help", "error", "Bad request.");
  const back = `/admin/help/${id.data}`;
  const onAir = fd.get("on_air") === "on";
  const showLedger = fd.get("show_ledger") === "on";

  const parsed = buildPayload({ ...ENTITIES.work, fields: PROJECT_FIELDS }, (n) => (fd.has(n) ? String(fd.get(n)) : null));
  if (!parsed.ok) flash(back, "error", parsed.errors.join(". ") + ".");

  const db = await createClient();
  const { data: g } = await db.from("grant_requests").select("id, status, decision, completed_at").eq("id", id.data).maybeSingle();
  if (!g) flash("/admin/help", "error", "Case not found.");
  if (g!.status !== "Closed" || g!.decision !== "Approved") flash(back, "error", "Only a completed case can go on the website.");

  const admin = createAdminClient();
  if (!admin) flash(back, "error", "The service key is not set on the server.");
  const media = (parsed.data!.media as { type: "image" | "video"; url: string }[]) ?? [];
  const row = {
    ...parsed.data!,
    cover_url: media.find((m) => m.type === "image")?.url ?? null,
    happened_on: (g!.completed_at ?? new Date().toISOString()).slice(0, 10),
    is_published: onAir,
    grant_id: id.data,
  };
  const { data: old } = await admin!.from("works").select("id").eq("grant_id", id.data).maybeSingle();
  let workId = old?.id as string | undefined;
  if (workId) {
    const { error } = await admin!.from("works").update(row).eq("id", workId);
    if (error) flash(back, "error", "Could not save the project.");
  } else {
    const { data, error } = await admin!.from("works").insert(row).select("id").single();
    if (error || !data) flash(back, "error", /grant_id/.test(error?.message ?? "") ? "Run migration 0010 in Supabase first." : "Could not save the project.");
    workId = data!.id as string;
  }
  const { error: ge } = await db.from("grant_requests").update({ on_air: onAir, show_ledger: showLedger }).eq("id", id.data);
  // the two verification-evidence switches (migration 0019); a case without evidence keeps both off
  const evidence = await db.from("grant_requests").update({ show_verification_photos: fd.get("show_verification_photos") === "on", show_verification_location: fd.get("show_verification_location") === "on" }).eq("id", id.data);
  if (evidence.error && (fd.get("show_verification_photos") === "on" || fd.get("show_verification_location") === "on")) flash(back, "error", "Saved, but the verification switches need the latest database update (migration 0019).");
  if (ge) flash(back, "error", "Saved the project, but could not save the two switches.");

  await audit(staff.id, onAir ? "on_air" : "off_air", "grant_requests", id.data, { show_ledger: showLedger, work: workId });
  await logCase(id.data, staff, onAir ? "on_air" : "off_air", showLedger ? "Cost ledger is public" : "");
  updateTag("works"); updateTag(`work:${workId}`);
  revalidatePath("/[lang]/work", "page"); revalidatePath("/[lang]/work/[id]", "page"); revalidatePath(back);
  flash(back, "ok", onAir ? "Saved. The case is on air on the Our Work page." : "Saved. It is not shown on the website.");
}
