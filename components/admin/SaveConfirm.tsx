"use client";

import { PBtn } from "@/components/Busy";

const pick = (f: HTMLFormElement, name: string) => {
  const el = f.elements.namedItem(name);
  return el instanceof HTMLSelectElement ? el.selectedOptions[0]?.text.split(" · ")[0].trim() : undefined;
};
const num = (v: string) => Number(v.replace(/,/g, ""));

/** The Save button of a voucher: stops mistakes by showing a short summary and asking "Is this right?" first. */
export function SaveConfirm({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <PBtn className={className} onClick={(e) => {
      const f = e.currentTarget.form;
      if (!f) return;
      const fd = new FormData(f);
      let total = 0;
      const lines = fd.get("lines");
      if (typeof lines === "string") {
        let n = 0;
        try { const arr = JSON.parse(lines) as { amount: number }[]; n = arr.length; total = arr.reduce((s, l) => s + l.amount, 0); } catch { /* ignore */ }
        if (n === 0) { e.preventDefault(); window.alert("There is no line yet.\n\nPick a case or expense head, write the narration and amount, then press \"Add line\"."); return; }
      } else total = num(String(fd.get("amount") ?? "0"));
      if (!(total > 0)) { e.preventDefault(); window.alert("Please write the amount first."); return; }
      const rows = [`${title}`, `Date: ${fd.get("date") ?? ""}`, `Total: Rs. ${total.toLocaleString("en-PK")}`];
      const acc = pick(f, "account"); if (acc) rows.push(`Account: ${acc}`);
      const to = pick(f, "to"), from = pick(f, "from"); if (to && from) rows.push(`From ${from} to ${to}`);
      if (!window.confirm(`${rows.join("\n")}\n\nIs this right? After saving it cannot be changed without the super admin.`)) e.preventDefault();
    }}>{children}</PBtn>
  );
}
