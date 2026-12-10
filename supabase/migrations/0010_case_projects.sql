-- 0010: charity case -> cost ledger -> cash book -> project on the "Our Work" page.
-- Safe to run more than once.

-- Dates the report needs, and the two switches staff use when a finished case goes on the website.
alter table public.grant_requests add column if not exists assigned_at  timestamptz;
alter table public.grant_requests add column if not exists completed_at timestamptz;
alter table public.grant_requests add column if not exists on_air       boolean not null default false;
alter table public.grant_requests add column if not exists show_ledger  boolean not null default false;
update public.grant_requests set assigned_at = updated_at where assigned_at is null and status <> 'New' and assigned_to <> '';
update public.grant_requests set completed_at = updated_at where completed_at is null and status = 'Closed' and decision = 'Approved';

-- The Our Work item that belongs to a case.
alter table public.works add column if not exists grant_id uuid unique references public.grant_requests (id) on delete set null;

-- The case cost ledger: Dr = money spent on the case, Cr = money returned / a correction.
create table if not exists public.case_costs (
  id            uuid primary key default gen_random_uuid(),
  grant_id      uuid not null references public.grant_requests (id) on delete cascade,
  cost_date     date not null,
  details       text not null,
  debit         numeric(14, 2) not null default 0,
  credit        numeric(14, 2) not null default 0,
  cash_entry_id uuid references public.cash_entries (id) on delete set null,
  created_by    uuid references auth.users (id),
  created_at    timestamptz not null default now(),
  constraint case_costs_one_side check ((debit > 0 and credit = 0) or (credit > 0 and debit = 0))
);
create index if not exists case_costs_grant_idx on public.case_costs (grant_id, cost_date, created_at);

alter table public.case_costs enable row level security;
drop policy if exists "staff read case costs" on public.case_costs;
create policy "staff read case costs" on public.case_costs for select using (public.current_role_is('super_admin', 'finance', 'viewer'));
-- No insert/update/delete policy on purpose: rows are only added through post_case_cost() below, and never edited or deleted
-- (to correct a mistake, add an opposite entry, the same rule as the cash book).

-- Adds one cost (Dr) or refund (Cr) to a case AND the matching cash book entry in ONE transaction.
--   cost   -> cash book "Outflow"  (Credit column)
--   refund -> cash book "Inflow"   (Debit column)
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
  if not public.current_role_is('super_admin', 'finance') then raise exception 'not allowed'; end if;
  if (d > 0) = (c > 0) then raise exception 'enter either a cost or a refund, above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > (now() at time zone 'Asia/Karachi')::date then raise exception 'the date cannot be in the future'; end if;
  select * into g from public.grant_requests where id = p_grant for update;
  if not found then raise exception 'case not found'; end if;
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

-- Cash book: the balance before a date, so every month can show a running balance.
create or replace function public.cash_opening(p_before date) returns numeric
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(case when entry_type = 'Inflow' then amount else -amount end), 0) from public.cash_entries where entry_date < p_before;
$$;

revoke execute on function public.post_case_cost(uuid, date, text, numeric, numeric) from public, anon;
revoke execute on function public.cash_opening(date) from public, anon;
grant execute on function public.post_case_cost(uuid, date, text, numeric, numeric) to authenticated, service_role;
grant execute on function public.cash_opening(date) to authenticated, service_role;
