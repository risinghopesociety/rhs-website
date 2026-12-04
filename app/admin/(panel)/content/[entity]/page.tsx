import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteEntity } from "../actions";
import { Badge, Flash, H1, Table, Td, btn2Cls, btnCls, dmy } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/auth";
import { ENTITIES, type Bi } from "@/lib/admin/entities";
import { optimize } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

type Row = Record<string, unknown> & { id: string; is_published: boolean };

export default async function EntityList({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireStaff(["super_admin", "editor"]);
  const { entity: key } = await params;
  const entity = ENTITIES[key];
  if (!entity) notFound();
  const sp = await searchParams;

  const { data } = await (await createClient()).from(entity.table).select("*").order(entity.order.column, { ascending: entity.order.ascending, nullsFirst: false }).limit(300);
  const rows = (data ?? []) as Row[];
  const titleOf = (r: Row) => ((r[entity.titleField] as Bi | null)?.en || "(no title)");

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <H1 sub="Changes go live on the website within seconds.">{entity.title}</H1>
        <Link href={`/admin/content/${key}/new`} className={btnCls}>Add {entity.singular}</Link>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <Table head={["", "Title", ...(entity.dateField ? ["Date"] : []), "Shown", ""]} empty={rows.length ? undefined : `No ${entity.title.toLowerCase()} yet.`}>
        {rows.map((r) => (
          <tr key={r.id}>
            <Td className="w-20">
              {entity.imageField && r[entity.imageField] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={optimize(r[entity.imageField] as string, { w: 112, h: 112, crop: "fill" })} alt="" className="size-14 rounded-lg object-cover" /> : null}
            </Td>
            <Td><Link href={`/admin/content/${key}/${r.id}`} className="font-semibold text-green hover:underline">{titleOf(r)}</Link></Td>
            {entity.dateField && <Td className="whitespace-nowrap">{dmy(r[entity.dateField] as string | null)}</Td>}
            <Td><Badge value={r.is_published ? "Active" : "Closed"} /></Td>
            <Td>
              <div className="flex justify-end gap-2">
                <Link href={`/admin/content/${key}/${r.id}`} className={btn2Cls}>Edit</Link>
                <form action={deleteEntity}><input type="hidden" name="entity" value={key} /><input type="hidden" name="id" value={r.id} /><PBtn className={btn2Cls}>Delete</PBtn></form>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
