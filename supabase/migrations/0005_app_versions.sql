-- Android app releases. Exactly one version is "current" (the one the website's download button points to).

alter table public.app_versions add column if not exists size_bytes bigint;
alter table public.app_versions add column if not exists released_by uuid references auth.users (id);

-- Publish a new version and make it the current one, in a single step (the old current one is switched off first).
create function public.publish_app_version(p_name text, p_code int, p_url text, p_notes jsonb, p_size bigint)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  if p_code <= coalesce((select max(version_code) from public.app_versions), 0) then
    raise exception 'version code must be higher than the last release (%).', (select max(version_code) from public.app_versions);
  end if;
  update public.app_versions set is_current = false where is_current;
  insert into public.app_versions (version_name, version_code, apk_url, release_notes, size_bytes, is_current, released_by)
  values (p_name, p_code, p_url, p_notes, p_size, true, auth.uid())
  returning id into new_id;
  return new_id;
end $$;

-- Roll back (or forward) to an older release.
create function public.set_current_app_version(p_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not exists (select 1 from public.app_versions where id = p_id) then raise exception 'version not found'; end if;
  update public.app_versions set is_current = false where is_current and id <> p_id;
  update public.app_versions set is_current = true where id = p_id;
end $$;

revoke execute on function public.publish_app_version(text, int, text, jsonb, bigint) from public, anon;
revoke execute on function public.set_current_app_version(uuid) from public, anon;
grant execute on function public.publish_app_version(text, int, text, jsonb, bigint) to authenticated, service_role;
grant execute on function public.set_current_app_version(uuid) to authenticated, service_role;

-- Cashbook totals for one month and for all time (computed in the database, so it stays correct with thousands of entries).
create function public.cash_summary(p_month_start date)
returns table (month_in numeric, month_out numeric, total_in numeric, total_out numeric)
language sql stable security invoker set search_path = public as $$
  select
    coalesce(sum(amount) filter (where entry_type = 'Inflow'  and entry_date >= p_month_start and entry_date < p_month_start + interval '1 month'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Outflow' and entry_date >= p_month_start and entry_date < p_month_start + interval '1 month'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Inflow'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Outflow'), 0)
  from public.cash_entries;
$$;
revoke execute on function public.cash_summary(date) from public, anon;
grant execute on function public.cash_summary(date) to authenticated, service_role;
