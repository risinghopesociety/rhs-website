import Link from "next/link";
import { notFound } from "next/navigation";
import { saveEntity } from "../../actions";
import { ImageField, MediaListField } from "@/components/admin/MediaFields";
import { Card, Flash, H1, Label, StickyActions, btn2Cls, btnCls, inputCls } from "@/components/admin/ui";
import { requireModule } from "@/lib/admin/auth";
import { ENTITIES, type Bi } from "@/lib/admin/entities";
import { createClient } from "@/lib/supabase/server";
import { PBtn } from "@/components/Busy";

export default async function EntityEdit({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireModule("setup");
  const { entity: key, id } = await params;
  const entity = ENTITIES[key];
  if (!entity) notFound();
  const sp = await searchParams;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  let row: Record<string, unknown> = { is_published: true, sort_order: 0, published_on: new Date().toISOString().slice(0, 10) };
  if (!isNew) {
    const { data } = await (await createClient()).from(entity.table).select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    row = data;
  }
  const bi = (n: string) => (row[n] as Bi | null) ?? { en: "", ur: "" };

  return (
    <>
      <Link href={`/admin/content/${key}`} className="mb-2 inline-flex min-h-11 items-center text-green hover:underline">← {entity.title}</Link>
      <H1>{isNew ? `Add ${entity.singular}` : `Edit ${entity.singular}`}</H1>
      <Flash ok={sp.ok} error={sp.error} />
      <form action={saveEntity} className="max-w-3xl space-y-4 sm:space-y-6">
        <input type="hidden" name="entity" value={key} />
        <input type="hidden" name="id" value={id} />
        <Card className="space-y-6">
          {entity.fields.map((f) => {
            switch (f.kind) {
              case "bi":
                return (
                  <div key={f.name} className="grid gap-4 md:grid-cols-2">
                    <div><Label htmlFor={`${f.name}_en`}>{f.label} (English){f.required && " *"}</Label><input id={`${f.name}_en`} name={`${f.name}_en`} defaultValue={bi(f.name).en} className={inputCls} /></div>
                    <div><Label htmlFor={`${f.name}_ur`}>{f.label} (اردو)</Label><input id={`${f.name}_ur`} name={`${f.name}_ur`} defaultValue={bi(f.name).ur} dir="rtl" lang="ur" className={inputCls} /></div>
                  </div>
                );
              case "bi-area":
                return (
                  <div key={f.name} className="grid gap-4">
                    <div><Label htmlFor={`${f.name}_en`}>{f.label} (English){f.required && " *"}</Label><textarea id={`${f.name}_en`} name={`${f.name}_en`} rows={6} defaultValue={bi(f.name).en} className={inputCls} /></div>
                    <div><Label htmlFor={`${f.name}_ur`}>{f.label} (اردو)</Label><textarea id={`${f.name}_ur`} name={`${f.name}_ur`} rows={6} defaultValue={bi(f.name).ur} dir="rtl" lang="ur" className={inputCls} /></div>
                  </div>
                );
              case "image":
                return <div key={f.name}><span className="text-sm font-medium text-ink">{f.label}</span><ImageField name={f.name} defaultValue={(row[f.name] as string) ?? ""} label={f.label} /></div>;
              case "media":
                return <div key={f.name}><span className="text-sm font-medium text-ink">{f.label}</span>{f.help && <p className="text-sm text-muted">{f.help}</p>}<MediaListField name={f.name} defaultValue={(row[f.name] as { type: "image" | "video"; url: string }[]) ?? []} /></div>;
              case "youtube":
                return <div key={f.name}><Label htmlFor={f.name}>{f.label}</Label><input id={f.name} name={f.name} dir="ltr" placeholder="https://youtu.be/…" defaultValue={row[f.name] ? `https://youtu.be/${row[f.name]}` : ""} className={inputCls} /></div>;
              case "phone":
              case "email":
              case "link":
              case "year":
                return <div key={f.name} className="max-w-xl"><Label htmlFor={f.name}>{f.label}</Label><input id={f.name} name={f.name} dir="ltr" inputMode={f.kind === "phone" ? "tel" : f.kind === "year" ? "numeric" : f.kind === "email" ? "email" : "url"} placeholder={f.kind === "link" ? "https://…" : undefined} defaultValue={(row[f.name] as string) ?? ""} className={inputCls} /></div>;
              case "date":
                return <div key={f.name} className="max-w-xs"><Label htmlFor={f.name}>{f.label}{f.required && " *"}</Label><input id={f.name} name={f.name} type="date" defaultValue={(row[f.name] as string) ?? ""} className={inputCls} /></div>;
              case "number":
                return <div key={f.name} className="max-w-xs"><Label htmlFor={f.name}>{f.label}</Label><input id={f.name} name={f.name} inputMode="numeric" pattern="-?[0-9]*" defaultValue={String(row[f.name] ?? 0)} className={inputCls} /></div>;
              case "bool":
                return <label key={f.name} className="flex min-h-11 items-center gap-3 font-medium text-ink"><input type="checkbox" name={f.name} defaultChecked={Boolean(row[f.name])} className="size-6 shrink-0 accent-green" />{f.label}</label>;
            }
          })}
        </Card>
        <StickyActions><PBtn className={`${btnCls} flex-1 sm:flex-none`}>Save</PBtn><Link href={`/admin/content/${key}`} className={`${btn2Cls} flex-1 sm:flex-none`}>Cancel</Link></StickyActions>
      </form>
    </>
  );
}
