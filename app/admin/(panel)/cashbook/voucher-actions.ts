"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule, requireStaff } from "@/lib/admin/auth";
import { audit, flash } from "@/lib/admin/util";
import { dbMessage } from "@/lib/vouchers";
import { readExtras, saveExtras } from "@/lib/voucher-extras";
import { todayKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const uuid = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.coerce.number().positive().max(1_000_000_000);
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const fields = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));
const voucherPage = (id: string) => `/admin/cashbook/voucher/${id}`;
const refresh = () => { for (const p of ["/admin/cashbook", "/admin/cashbook/issue", "/admin/cashbook/transfer", "/admin/cashbook/expenses", "/admin/cashbook/requests"]) revalidatePath(p); };

const lineSchema = z.object({
  grant: z.union([uuid, z.null()]), head: z.union([uuid, z.null()]),
  narration: text(2, 200), amount: z.coerce.number().positive().max(1_000_000_000),
});

/** Debit voucher: one or more lines, each paying a charity case or an expense head, all from one account. */
export async function issueDebit(fd: FormData) {
  const staff = await requireModule("cashbook");
  const back = String(fd.get("back")) === "expenses" ? "/admin/cashbook/expenses" : "/admin/cashbook/issue";
  const p = z.object({ account: uuid, date, details: z.string().trim().max(200), party: z.string().trim().max(120) }).safeParse(fields(fd, ["account", "date", "details", "party"]));
  if (!p.success) flash(back, "error", "Choose the account and a date.");
  let lines: z.infer<typeof lineSchema>[] = [];
  try {
    const parsed = z.array(lineSchema).min(1).max(30).safeParse(JSON.parse(String(fd.get("lines") ?? "[]")));
    if (!parsed.success) throw new Error("bad");
    lines = parsed.data;
  } catch { flash(back, "error", "Add at least one line (case or expense head, narration and amount) before saving."); }
  const v = p.data!;
  if (lines.some((l) => !!l.grant === !!l.head)) flash(back, "error", "Each line needs a case or an expense head.");
  if (v.date > todayKarachi()) flash(back, "error", "The date cannot be in the future.");
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const ex = readExtras(fd, total);
  if (!ex.ok) flash(back, "error", ex.error);
  const { data, error } = await (await createClient()).rpc("issue_debit", { p_account: v.account, p_date: v.date, p_party: v.party, p_narration: v.details, p_lines: lines });
  if (error || !data) flash(back, "error", dbMessage(error, "Could not issue the voucher. Nothing was recorded. Run migrations 0015 and 0016 if you have not."));
  if (ex.ok) await saveExtras(data as string, ex);
  await audit(staff.id, "issue_debit", "vouchers", data as string, { total, lines: lines.length });
  refresh();
  flash(voucherPage(data as string), "ok", "Debit voucher saved. Print it from here.");
}

export async function issueTransfer(fd: FormData) {
  const staff = await requireModule("cashbook");
  const back = "/admin/cashbook/transfer";
  const p = z.object({ from: uuid, to: uuid, date, amount: money, details: text(2, 200) }).safeParse(fields(fd, ["from", "to", "date", "amount", "details"]));
  if (!p.success) flash(back, "error", "Choose both accounts, a date, the reason and an amount above zero.");
  const v = p.data!;
  if (v.from === v.to) flash(back, "error", "Choose two different accounts.");
  if (v.date > todayKarachi()) flash(back, "error", "The date cannot be in the future.");
  const ex = readExtras(fd, v.amount);
  if (!ex.ok) flash(back, "error", ex.error);
  const { data, error } = await (await createClient()).rpc("issue_transfer", { p_date: v.date, p_from: v.from, p_to: v.to, p_amount: v.amount, p_details: v.details });
  if (error || !data) flash(back, "error", dbMessage(error, "Could not transfer. Nothing was recorded."));
  if (ex.ok) await saveExtras(data as string, ex);
  await audit(staff.id, "issue_transfer", "vouchers", data as string, { amount: v.amount, from: v.from, to: v.to });
  refresh();
  flash(voucherPage(data as string), "ok", "Journal voucher saved.");
}

export async function addAccount(fd: FormData) {
  const staff = await requireModule("cashbook");
  const back = "/admin/cashbook/transfer";
  const p = z.object({ name: text(2, 60), kind: z.enum(["cash", "bank", "wallet"]) }).safeParse(fields(fd, ["name", "kind"]));
  if (!p.success) flash(back, "error", "Write the account name (at least 2 letters).");
  const { error } = await (await createClient()).from("fund_accounts").insert(p.data!);
  if (error) flash(back, "error", error.code === "23505" ? "An account with this name already exists." : "Could not add the account.");
  await audit(staff.id, "add_account", "fund_accounts", null, p.data!);
  refresh();
  flash(back, "ok", `Account "${p.data!.name}" added. Move money into it with a transfer.`);
}

export async function addHead(fd: FormData) {
  const staff = await requireModule("cashbook");
  const back = "/admin/cashbook/expenses";
  const p = z.object({ name: text(2, 60) }).safeParse(fields(fd, ["name"]));
  if (!p.success) flash(back, "error", "Write the head name (at least 2 letters).");
  const { error } = await (await createClient()).from("expense_heads").insert(p.data!);
  if (error) flash(back, "error", error.code === "23505" ? "This head already exists." : "Could not add the head.");
  await audit(staff.id, "add_head", "expense_heads", null, p.data!);
  refresh();
  flash(back, "ok", `Head "${p.data!.name}" added.`);
}

/** Super admin: switch an expense head or an account on or off (nothing is ever erased). */
export async function toggleActive(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const table = String(fd.get("table")) === "fund_accounts" ? "fund_accounts" : "expense_heads";
  const back = table === "fund_accounts" ? "/admin/cashbook/transfer" : "/admin/cashbook/expenses";
  const id = uuid.safeParse(String(fd.get("id")));
  if (!id.success) flash(back, "error", "Bad request.");
  const on = String(fd.get("on")) === "1";
  const db = await createClient();
  if (table === "fund_accounts" && !on) {
    const { data } = await db.from("fund_accounts").select("is_default").eq("id", id.data).maybeSingle();
    if (data?.is_default) flash(back, "error", "The main account cannot be switched off.");
    const { data: bal } = await db.rpc("account_balance", { p_acc: id.data });
    if (Number(bal ?? 0) !== 0) flash(back, "error", "Move the money out of this account first.");
  }
  const { error } = await db.from(table).update({ is_active: on }).eq("id", id.data);
  if (error) flash(back, "error", "Could not save.");
  await audit(staff.id, on ? "enable" : "disable", table, id.data, {});
  refresh();
  flash(back, "ok", on ? "Switched on." : "Switched off. Old vouchers are not affected.");
}

const changeSchema = z.object({ id: uuid, date, amount: money, details: text(0, 200), party: z.string().trim().max(120), reason: text(5, 300) });
const CH = ["id", "date", "amount", "details", "party", "reason"];

/** Staff ask for a change or a cancellation; the super admin decides. */
export async function requestVoucherChange(fd: FormData) {
  const staff = await requireModule("cashbook");
  const id = uuid.safeParse(String(fd.get("id")));
  if (!id.success) flash("/admin/cashbook", "error", "Bad request.");
  const back = voucherPage(id.data!);
  const action = String(fd.get("action")) === "cancel" ? "cancel" : "edit";
  let proposed: Record<string, unknown> | null = null;
  let reason = String(fd.get("reason") ?? "").trim();
  if (action === "edit") {
    const p = changeSchema.safeParse(fields(fd, CH));
    if (!p.success) flash(back, "error", "Check the date, amount, details and write the reason (at least 5 letters).");
    if (p.data!.date > todayKarachi()) flash(back, "error", "The date cannot be in the future.");
    proposed = { date: p.data!.date, amount: p.data!.amount, details: p.data!.details, party: p.data!.party };
    reason = p.data!.reason;
  } else if (reason.length < 5) flash(back, "error", "Write the reason for cancelling (at least 5 letters).");
  const db = await createClient();
  const { data: v } = await db.from("vouchers").select("status, kind").eq("id", id.data).maybeSingle();
  if (!v || v.status !== "Active") flash(back, "error", "This voucher cannot be changed.");
  const { count } = await db.from("voucher_requests").select("id", { count: "exact", head: true }).eq("voucher_id", id.data).eq("status", "Pending");
  if (count) flash(back, "error", "A request for this voucher is already waiting for the super admin.");
  const { error } = await db.from("voucher_requests").insert({ voucher_id: id.data, action, proposed, reason, requested_by: staff.id, requested_name: staff.name });
  if (error) flash(back, "error", "Could not send the request.");
  await audit(staff.id, "voucher_request", "vouchers", id.data, { action });
  refresh(); revalidatePath(back);
  flash(back, "ok", "Request sent. The voucher stays as it is until the super admin approves.");
}

/** Super admin changes or cancels directly (reason always required, always logged). */
export async function superChangeVoucher(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const p = changeSchema.safeParse(fields(fd, CH));
  const id = String(fd.get("id") ?? "");
  if (!p.success) flash(voucherPage(id), "error", "Check the date, amount, details and write the reason (at least 5 letters).");
  const v = p.data!;
  const { error } = await (await createClient()).rpc("change_voucher", { p_id: v.id, p_date: v.date, p_details: v.details, p_amount: v.amount, p_party: v.party, p_reason: v.reason });
  if (error) flash(voucherPage(v.id), "error", dbMessage(error, "Could not change the voucher."));
  await audit(staff.id, "voucher_change", "vouchers", v.id, { amount: v.amount, reason: v.reason });
  refresh(); revalidatePath(voucherPage(v.id));
  flash(voucherPage(v.id), "ok", "Voucher changed. The cash book and the case ledger are updated, and the old values are kept in its history.");
}

const lineEdit = z.array(z.object({ line_no: z.number().int().min(1).max(30), narration: text(2, 200), amount: z.coerce.number().positive().max(1_000_000_000) })).min(1).max(30);

/** Super admin edits a debit voucher: date, party and the narration / amount of every line. */
export async function superChangeDebitLines(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const id = uuid.safeParse(String(fd.get("id")));
  if (!id.success) flash("/admin/cashbook", "error", "Bad request.");
  const back = voucherPage(id.data!);
  const nos = fd.getAll("line_no"), narr = fd.getAll("narration"), amts = fd.getAll("amount");
  const r = lineEdit.safeParse(nos.map((n, i) => ({ line_no: Number(n), narration: String(narr[i] ?? ""), amount: String(amts[i] ?? "").replace(/,/g, "") })));
  const lines = r.success ? r.data : null;
  const d = date.safeParse(String(fd.get("date") ?? ""));
  const reason = String(fd.get("reason") ?? "").trim();
  if (!lines || !d.success) flash(back, "error", "Check every line: narration (2 letters or more) and amount above zero.");
  if (d.data! > todayKarachi()) flash(back, "error", "The date cannot be in the future.");
  if (reason.length < 5) flash(back, "error", "Write the reason for the change (at least 5 letters).");
  const { error } = await (await createClient()).rpc("change_debit_lines", { p_id: id.data, p_date: d.data, p_party: String(fd.get("party") ?? "").trim().slice(0, 120), p_lines: lines, p_reason: reason });
  if (error) flash(back, "error", dbMessage(error, "Could not change the voucher."));
  await audit(staff.id, "voucher_change", "vouchers", id.data!, { lines: lines!.length, reason });
  refresh(); revalidatePath(back);
  flash(back, "ok", "Voucher changed. The cash book and the case ledger are updated, and the old values are kept in its history.");
}

export async function superCancelVoucher(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const id = uuid.safeParse(String(fd.get("id")));
  const reason = String(fd.get("reason") ?? "").trim();
  if (!id.success) flash("/admin/cashbook", "error", "Bad request.");
  if (reason.length < 5) flash(voucherPage(id.data!), "error", "Write the reason for cancelling (at least 5 letters).");
  const { error } = await (await createClient()).rpc("cancel_voucher", { p_id: id.data, p_reason: reason });
  if (error) flash(voucherPage(id.data!), "error", dbMessage(error, "Could not cancel the voucher."));
  await audit(staff.id, "voucher_cancel", "vouchers", id.data!, { reason });
  refresh(); revalidatePath(voucherPage(id.data!));
  flash(voucherPage(id.data!), "ok", "Voucher cancelled. Opposite entries were added to the cash book; nothing was erased.");
}

export async function decideVoucherRequest(fd: FormData) {
  const staff = await requireStaff(["super_admin"]);
  const back = "/admin/cashbook/requests";
  const id = uuid.safeParse(String(fd.get("id")));
  if (!id.success) flash(back, "error", "Bad request.");
  const approve = String(fd.get("decision")) === "approve";
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  const db = await createClient();
  const { data: r } = await db.from("voucher_requests").select("id, voucher_id, action, proposed, reason, status").eq("id", id.data).maybeSingle();
  if (!r || r.status !== "Pending") flash(back, "error", "That request was already decided.");
  if (approve) {
    const pr = (r!.proposed ?? {}) as { date?: string; amount?: number; details?: string; party?: string };
    const { error } = r!.action === "cancel"
      ? await db.rpc("cancel_voucher", { p_id: r!.voucher_id, p_reason: r!.reason })
      : await db.rpc("change_voucher", { p_id: r!.voucher_id, p_date: pr.date, p_details: pr.details, p_amount: pr.amount, p_party: pr.party ?? "", p_reason: r!.reason });
    if (error) flash(back, "error", dbMessage(error, "Could not apply the change."));
  }
  const { error: ue } = await db.from("voucher_requests").update({ status: approve ? "Approved" : "Rejected", decided_by: staff.id, decided_at: new Date().toISOString(), decision_note: note }).eq("id", id.data);
  if (ue) flash(back, "error", "The change was applied but the request could not be closed. Reload the page.");
  await audit(staff.id, approve ? "voucher_request_approved" : "voucher_request_rejected", "voucher_requests", id.data!, {});
  refresh();
  flash(back, "ok", approve ? "Approved and applied." : "Rejected. The voucher is unchanged.");
}
