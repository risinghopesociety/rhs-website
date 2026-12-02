"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { ENTITIES, buildPayload } from "@/lib/admin/entities";
import { audit, flash } from "@/lib/admin/util";
import { createClient } from "@/lib/supabase/server";

const ROLES = ["super_admin", "editor"] as const;

function refresh(entityKey: string, id?: string) {
  const e = ENTITIES[entityKey];
  e.tags.forEach((t) => updateTag(t));
  if (id && entityKey === "work") updateTag(`work:${id}`);
  e.publicPaths.forEach((p) => revalidatePath(`/[lang]/${p}`, "page"));
  revalidatePath(`/admin/content/${entityKey}`);
}

export async function saveEntity(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const key = String(fd.get("entity") ?? "");
  const entity = ENTITIES[key];
  if (!entity) flash("/admin", "error", "Unknown content type.");
  const idRaw = String(fd.get("id") ?? "new");
  const back = `/admin/content/${key}/${idRaw}`;
  const isNew = idRaw === "new";
  if (!isNew && !z.string().uuid().safeParse(idRaw).success) flash(`/admin/content/${key}`, "error", "Bad request.");

  const parsed = buildPayload(entity, (n) => (fd.has(n) ? String(fd.get(n)) : null));
  if (!parsed.ok) flash(back, "error", parsed.errors.join(". ") + ".");

  const db = await createClient();
  let id = isNew ? "" : idRaw;
  if (isNew) {
    const { data, error } = await db.from(entity.table).insert(parsed.data!).select("id").single();
    if (error || !data) flash(back, "error", "Could not save. You may not have permission.");
    id = data!.id as string;
  } else {
    const { error } = await db.from(entity.table).update(parsed.data!).eq("id", id);
    if (error) flash(back, "error", "Could not save. You may not have permission.");
  }
  await audit(staff.id, isNew ? "create" : "update", entity.table, id);
  refresh(key, id);
  flash(`/admin/content/${key}`, "ok", `${entity.singular[0].toUpperCase()}${entity.singular.slice(1)} saved. It is live on the website.`);
}

export async function deleteEntity(fd: FormData) {
  const staff = await requireStaff([...ROLES]);
  const key = String(fd.get("entity") ?? "");
  const entity = ENTITIES[key];
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!entity || !id.success) flash("/admin", "error", "Bad request.");
  const { error } = await (await createClient()).from(entity.table).delete().eq("id", id.data!);
  if (error) flash(`/admin/content/${key}`, "error", "Could not delete.");
  await audit(staff.id, "delete", entity.table, id.data!);
  refresh(key, id.data!);
  flash(`/admin/content/${key}`, "ok", "Deleted.");
}
