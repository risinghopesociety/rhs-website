-- The super admin chooses which parts of the office each staff member works in.
alter table public.profiles add column if not exists modules text[] not null default '{}';

create or replace function public.has_module(m text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
    where p.id = auth.uid() and coalesce(p.is_active, true) and (p.role = 'super_admin' or m = any (p.modules)));
$$;
revoke execute on function public.has_module(text) from public, anon;
grant execute on function public.has_module(text) to authenticated, service_role;

-- Row level security still asks "is this person finance / editor / viewer?". A staff member's modules now
-- count as those roles for the database, so the parts they were given actually work:
--   finance: members, charity entry, cash book, charity help, messages, setup  (money and records)
--   editor : setup, messages                                                     (website content)
--   viewer : any module                                                          (read access)
create or replace function public.current_role_is(variadic roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and coalesce(p.is_active, true) and (
      p.role = any (roles)
      or ('finance' = any (roles) and p.modules && array['members','donations','cashbook','help','messages','setup'])
      or ('editor'  = any (roles) and p.modules && array['setup','messages'])
      or ('viewer'  = any (roles) and cardinality(p.modules) > 0)
    )
  );
$$;

-- Adding a case cost: the super admin, anyone given "Charity help", or the person the case is assigned to.
create or replace function public.post_case_cost(p_grant uuid, p_date date, p_details text, p_debit numeric, p_credit numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  g public.grant_requests;
  d numeric := coalesce(p_debit, 0);
  c numeric := coalesce(p_credit, 0);
  txt text := btrim(coalesce(p_details, ''));
  ce uuid;
  cid uuid;
begin
  select * into g from public.grant_requests where id = p_grant for update;
  if not found then raise exception 'not allowed'; end if;
  if not (public.has_module('help') or (g.assigned_user is not null and g.assigned_user = auth.uid())) then
    raise exception 'not allowed';
  end if;
  if (d > 0) = (c > 0) then raise exception 'enter either a cost or a refund, above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > (now() at time zone 'Asia/Karachi')::date then raise exception 'the date cannot be in the future'; end if;
  if g.decision <> 'Approved' or g.status = 'Closed' then raise exception 'costs can only be added while the case is under process'; end if;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by)
  values (case when d > 0 then 'Outflow' else 'Inflow' end, p_date, 'Case ' || g.crn || ' - ' || txt, greatest(d, c),
          case when d > 0 then 'Case cost' else 'Case refund' end, auth.uid())
  returning id into ce;

  insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
  values (p_grant, p_date, txt, d, c, ce, auth.uid())
  returning id into cid;
  return cid;
end $$;
revoke execute on function public.post_case_cost(uuid, date, text, numeric, numeric) from public, anon;
grant execute on function public.post_case_cost(uuid, date, text, numeric, numeric) to authenticated, service_role;
