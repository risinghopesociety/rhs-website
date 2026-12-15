import Link from "next/link";
import { Badge, dmy, rs } from "@/components/admin/ui";
import { voucherSubject, type Voucher } from "@/lib/vouchers";

/** Vouchers as cards (works on a phone). */
export function VoucherList({ rows, accName, headName, cases, empty }: {
  rows: Voucher[]; accName: Map<string, string>; headName: Map<string, string>; cases: Map<string, { crn: string; name: string }>; empty: string;
}) {
  if (!rows.length) return <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-muted">{empty}</p>;
  return (
    <ul className="grid gap-3 xl:grid-cols-2">
      {rows.map((v) => (
        <li key={v.id}>
          <Link href={`/admin/cashbook/voucher/${v.id}`} className="card-flat flex min-w-0 items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-ink/40">
            <span className="min-w-0">
              <span className="block font-semibold text-ink"><span dir="ltr">{v.voucher_no}</span> <span className="font-normal text-muted">· {dmy(v.voucher_date)}</span></span>
              <span className="mt-0.5 block break-words text-sm text-ink">{voucherSubject(v, headName, cases)}</span>
              <span className="block break-words text-sm text-muted">{v.kind === "transfer" ? v.party : [v.party, v.details].filter(Boolean).join(" · ")}</span>
              <span className="block text-sm text-muted">{accName.get(v.account_id) ?? ""}</span>
            </span>
            <span className="shrink-0 text-end">
              <span className={`block text-lg font-semibold ${v.status === "Cancelled" ? "text-muted line-through" : "text-ink"}`}>{rs(v.amount)}</span>
              {v.status === "Cancelled" && <Badge value="Cancelled" />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
