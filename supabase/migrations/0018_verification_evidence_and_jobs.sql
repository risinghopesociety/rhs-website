-- 1) Verification evidence: photos (private) and an optional Google Maps location, added by the member who verifies.
alter table public.grant_requests add column if not exists verification_photos text[] not null default '{}';
alter table public.grant_requests add column if not exists verification_location text not null default '';

-- 2) "Cash book" and "Charity entry" are one job now (Cash book / Accountant): whoever has one has the other.
create or replace function public.has_module(m text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
    where p.id = auth.uid() and coalesce(p.is_active, true) and (
      p.role = 'super_admin' or m = any (p.modules)
      or (m = 'donations' and 'cashbook' = any (p.modules))
      or (m = 'cashbook' and 'donations' = any (p.modules))));
$$;
revoke execute on function public.has_module(text) from public, anon;
grant execute on function public.has_module(text) to authenticated, service_role;

-- old accounts that had "Charity entry" now simply have "Cash book / Accountant"
update public.profiles set modules = (select array_agg(distinct case when x = 'donations' then 'cashbook' else x end) from unnest(modules) x)
 where 'donations' = any (modules);
