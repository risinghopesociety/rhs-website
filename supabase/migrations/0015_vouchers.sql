-- 0015: accounts, vouchers (receipt / payment / transfer), expense heads. Safe to run more than once.
-- Every money movement now carries a voucher number. Payments and transfers can only be changed or cancelled
-- by the super admin; other staff send a request that the super admin approves.

-- 1) Where the money is kept (cash in hand, a bank, a wallet). Old cash book entries belong to "Cash in hand".
create table if not exists public.fund_accounts (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (length(btrim(name)) between 2 and 60),
  kind        text not null default 'cash' check (kind in ('cash', 'bank', 'wallet')),
  is_default  boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create unique index if not exists fund_accounts_one_default on public.fund_accounts (is_default) where is_default;
insert into public.fund_accounts (name, kind, is_default) select 'Cash in hand', 'cash', true
  where not exists (select 1 from public.fund_accounts);

-- 2) Administrative expense heads.
create table if not exists public.expense_heads (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (length(btrim(name)) between 2 and 60),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
insert into public.expense_heads (name) values
  ('Transportation'), ('Stationery Expenses'), ('Printing & Publicity'), ('Office Rent'), ('Utilities (Electricity, Water)'),
  ('Telephone & Internet'), ('Salaries & Honorarium'), ('Repairs & Maintenance'), ('Events & Meetings'), ('Miscellaneous')
on conflict (name) do nothing;

-- 3) Vouchers.
create sequence if not exists public.voucher_rv_seq;
create sequence if not exists public.voucher_pv_seq;
create sequence if not exists public.voucher_tv_seq;

create table if not exists public.vouchers (
  id             uuid primary key default gen_random_uuid(),
  voucher_no     text not null unique,
  kind           text not null check (kind in ('receipt', 'payment', 'transfer')),
  purpose        text not null default '' check (purpose in ('', 'donation', 'refund', 'charity', 'expense')),
  voucher_date   date not null,
  account_id     uuid not null references public.fund_accounts (id),
  to_account_id  uuid references public.fund_accounts (id),
  amount         numeric(14, 2) not null check (amount > 0),
  party          text not null default '',
  details        text not null default '',
  grant_id       uuid references public.grant_requests (id) on delete set null,
  head_id        uuid references public.expense_heads (id),
  donation_id    uuid references public.charity_donations (id) on delete set null,
  status         text not null default 'Active' check (status in ('Active', 'Cancelled')),
  cancelled_at   timestamptz,
  cancelled_by   uuid references auth.users (id),
  cancel_reason  text not null default '',
  created_by     uuid references auth.users (id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz
);
create index if not exists vouchers_date_idx on public.vouchers (voucher_date desc, created_at desc);
create index if not exists vouchers_kind_idx on public.vouchers (kind, voucher_date desc);
create index if not exists vouchers_head_idx on public.vouchers (head_id, voucher_date) where head_id is not null;

-- cash book rows know their account, their voucher and whether they are one half of a transfer.
alter table public.cash_entries add column if not exists account_id uuid references public.fund_accounts (id);
alter table public.cash_entries add column if not exists voucher_id uuid references public.vouchers (id);
alter table public.cash_entries add column if not exists kind text not null default 'normal' check (kind in ('normal', 'transfer'));
update public.cash_entries set account_id = (select id from public.fund_accounts where is_default) where account_id is null;
create index if not exists cash_entries_account_idx on public.cash_entries (account_id, entry_date);
create index if not exists cash_entries_voucher_idx on public.cash_entries (voucher_id) where voucher_id is not null;

create or replace function public.cash_entry_default_account() returns trigger
language plpgsql as $$
begin
  if new.account_id is null then new.account_id := (select id from public.fund_accounts where is_default limit 1); end if;
  return new;
end $$;
drop trigger if exists cash_entry_default_account on public.cash_entries;
create trigger cash_entry_default_account before insert on public.cash_entries for each row execute function public.cash_entry_default_account();

-- 4) What changed on a voucher, and the requests staff send to the super admin.
create table if not exists public.voucher_log (
  id          uuid primary key default gen_random_uuid(),
  voucher_id  uuid not null references public.vouchers (id) on delete cascade,
  at          timestamptz not null default now(),
  actor       uuid references auth.users (id),
  actor_name  text not null default '',
  action      text not null,
  reason      text not null default '',
  before      jsonb,
  after       jsonb
);
create index if not exists voucher_log_voucher on public.voucher_log (voucher_id, at);

create table if not exists public.voucher_requests (
  id              uuid primary key default gen_random_uuid(),
  voucher_id      uuid not null references public.vouchers (id) on delete cascade,
  action          text not null check (action in ('edit', 'cancel')),
  proposed        jsonb,
  reason          text not null check (length(btrim(reason)) >= 5),
  status          text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  requested_by    uuid not null references auth.users (id),
  requested_name  text not null default '',
  requested_at    timestamptz not null default now(),
  decided_by      uuid references auth.users (id),
  decided_at      timestamptz,
  decision_note   text not null default ''
);
create index if not exists voucher_requests_status on public.voucher_requests (status, requested_at desc);

-- 5) Row level security. Money rows are written only by the functions below.
alter table public.fund_accounts     enable row level security;
alter table public.expense_heads     enable row level security;
alter table public.vouchers          enable row level security;
alter table public.voucher_log       enable row level security;
alter table public.voucher_requests  enable row level security;

drop policy if exists "money staff read accounts" on public.fund_accounts;
create policy "money staff read accounts" on public.fund_accounts for select using (public.has_module('cashbook') or public.has_module('donations') or public.has_module('help'));
drop policy if exists "cash staff add accounts" on public.fund_accounts;
create policy "cash staff add accounts" on public.fund_accounts for insert with check (public.has_module('cashbook'));
drop policy if exists "super admin edits accounts" on public.fund_accounts;
create policy "super admin edits accounts" on public.fund_accounts for update using (public.current_role_is('super_admin')) with check (public.current_role_is('super_admin'));

drop policy if exists "money staff read heads" on public.expense_heads;
create policy "money staff read heads" on public.expense_heads for select using (public.has_module('cashbook'));
drop policy if exists "cash staff add heads" on public.expense_heads;
create policy "cash staff add heads" on public.expense_heads for insert with check (public.has_module('cashbook'));
drop policy if exists "super admin edits heads" on public.expense_heads;
create policy "super admin edits heads" on public.expense_heads for update using (public.current_role_is('super_admin')) with check (public.current_role_is('super_admin'));

drop policy if exists "money staff read vouchers" on public.vouchers;
create policy "money staff read vouchers" on public.vouchers for select using (public.has_module('cashbook') or public.has_module('donations'));
drop policy if exists "money staff read voucher log" on public.voucher_log;
create policy "money staff read voucher log" on public.voucher_log for select using (public.has_module('cashbook') or public.has_module('donations'));

drop policy if exists "see own requests or all as super admin" on public.voucher_requests;
create policy "see own requests or all as super admin" on public.voucher_requests for select using (requested_by = auth.uid() or public.current_role_is('super_admin'));
drop policy if exists "cash staff sends a request" on public.voucher_requests;
create policy "cash staff sends a request" on public.voucher_requests for insert with check (requested_by = auth.uid() and status = 'Pending' and public.has_module('cashbook'));
drop policy if exists "super admin decides requests" on public.voucher_requests;
create policy "super admin decides requests" on public.voucher_requests for update using (public.current_role_is('super_admin')) with check (public.current_role_is('super_admin'));

revoke all on public.fund_accounts, public.expense_heads, public.vouchers, public.voucher_log, public.voucher_requests from anon;
grant select, insert, update on public.fund_accounts, public.expense_heads to authenticated;
grant select on public.vouchers, public.voucher_log to authenticated;
grant select, insert, update on public.voucher_requests to authenticated;
grant all on public.fund_accounts, public.expense_heads, public.vouchers, public.voucher_log, public.voucher_requests to service_role;

-- 6) Helpers.
create or replace function public.account_balance(p_acc uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when entry_type = 'Inflow' then amount else -amount end), 0) from public.cash_entries where account_id = p_acc;
$$;

create or replace function public.account_balances() returns table (id uuid, name text, kind text, is_default boolean, is_active boolean, balance numeric)
language sql stable security invoker set search_path = public as $$
  select a.id, a.name, a.kind, a.is_default, a.is_active,
         coalesce((select sum(case when e.entry_type = 'Inflow' then e.amount else -e.amount end) from public.cash_entries e where e.account_id = a.id), 0)
  from public.fund_accounts a order by a.is_default desc, a.name;
$$;

create or replace function public.cash_opening_acc(p_before date, p_acc uuid) returns numeric
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(case when entry_type = 'Inflow' then amount else -amount end), 0) from public.cash_entries where entry_date < p_before and account_id = p_acc;
$$;

-- Money moved between your own accounts is not money in or out of the organisation.
create or replace function public.cash_summary(p_month_start date)
returns table (month_in numeric, month_out numeric, total_in numeric, total_out numeric)
language sql stable security invoker set search_path = public as $$
  select
    coalesce(sum(amount) filter (where entry_type = 'Inflow'  and kind = 'normal' and entry_date >= p_month_start and entry_date < p_month_start + interval '1 month'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Outflow' and kind = 'normal' and entry_date >= p_month_start and entry_date < p_month_start + interval '1 month'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Inflow'  and kind = 'normal'), 0),
    coalesce(sum(amount) filter (where entry_type = 'Outflow' and kind = 'normal'), 0)
  from public.cash_entries;
$$;

create or replace function public._voucher_log(p_voucher uuid, p_action text, p_reason text, p_before jsonb, p_after jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.voucher_log (voucher_id, actor, actor_name, action, reason, before, after)
  values (p_voucher, auth.uid(), coalesce((select full_name from public.profiles where id = auth.uid()), ''), p_action, coalesce(p_reason, ''), p_before, p_after);
end $$;

create or replace function public._today() returns date language sql stable as $$ select (now() at time zone 'Asia/Karachi')::date $$;

-- 7) Charity Fund Received: the donation also issues a RECEIPT voucher (RV-).
drop function if exists public.add_donation(uuid, numeric, date, text, text, text, text, text);
create or replace function public.add_donation(
  p_member_id uuid, p_amount numeric, p_date date, p_method text default null,
  p_reference text default null, p_note text default null,
  p_donor_name text default null, p_cnic text default null, p_account uuid default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m public.members;
  r public.validation_rules;
  today date := public._today();
  new_valid date;
  new_status public.member_status;
  reactivated boolean := false;
  below_min boolean := false;
  days_added int := 0;
  donor text := p_donor_name;
  donor_cnic text := p_cnic;
  acc uuid := coalesce(p_account, (select id from public.fund_accounts where is_default limit 1));
  did uuid; vid uuid; vno text; eid uuid;
begin
  if not public.has_module('donations') then raise exception 'not allowed'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'amount must be above zero'; end if;
  if p_date is null or p_date > today then raise exception 'the date cannot be in the future'; end if;
  if not exists (select 1 from public.fund_accounts where id = acc and is_active) then raise exception 'choose an active account'; end if;

  if p_member_id is not null then
    select * into m from public.members where id = p_member_id for update;
    if not found then raise exception 'member not found'; end if;
    donor := m.full_name; donor_cnic := m.cnic;
    new_valid := m.valid_upto; new_status := m.status;
    select * into r from public.validation_rules where p_amount >= min_amount order by min_amount desc limit 1;
    if not found then
      below_min := true;
    else
      days_added := r.days;
      new_valid := p_date + r.days;
      if m.valid_upto is not null and m.valid_upto > new_valid then new_valid := m.valid_upto; end if;
      if m.status = 'Expired' and new_valid >= today then new_status := 'Active'; reactivated := true; end if;
      update public.members
         set valid_upto = new_valid, status = new_status, expired_on = case when reactivated then null else expired_on end,
             last_donation_on = p_date, last_donation_amount = p_amount
       where id = m.id;
    end if;
  end if;

  insert into public.charity_donations (member_id, cnic, donor_name, amount, donated_on, method, reference, note, valid_upto, days_added, rule_id)
  values (p_member_id, donor_cnic, donor, p_amount, p_date, p_method, p_reference, p_note, new_valid, days_added, r.id::text)
  returning id into did;

  vno := 'RV-' || lpad(nextval('public.voucher_rv_seq')::text, 6, '0');
  insert into public.vouchers (voucher_no, kind, purpose, voucher_date, account_id, amount, party, details, donation_id, created_by)
  values (vno, 'receipt', 'donation', p_date, acc, p_amount, coalesce(donor, 'Anonymous'),
          btrim(coalesce(p_method, '') || ' ' || coalesce(p_reference, '')), did, auth.uid())
  returning id into vid;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id)
  values ('Inflow', p_date, vno || ' - Charity - ' || coalesce(donor, 'Anonymous') || coalesce(' (' || donor_cnic || ')', ''), p_amount, coalesce(p_method, ''), auth.uid(), acc, vid);

  return jsonb_build_object('valid_upto', new_valid, 'days_added', days_added, 'reactivated', reactivated,
                            'below_minimum', below_min, 'status', new_status, 'voucher_no', vno);
end $$;
revoke execute on function public.add_donation(uuid, numeric, date, text, text, text, text, text, uuid) from public, anon;
grant execute on function public.add_donation(uuid, numeric, date, text, text, text, text, text, uuid) to authenticated, service_role;

-- 8) A cost added on a case page now also gets a voucher (PV- for a cost, RV- for a refund).
create or replace function public.post_case_cost(p_grant uuid, p_date date, p_details text, p_debit numeric, p_credit numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  g public.grant_requests;
  d numeric := coalesce(p_debit, 0);
  c numeric := coalesce(p_credit, 0);
  txt text := btrim(coalesce(p_details, ''));
  acc uuid := (select id from public.fund_accounts where is_default limit 1);
  ce uuid; cid uuid; vid uuid; vno text;
begin
  select * into g from public.grant_requests where id = p_grant for update;
  if not found then raise exception 'not allowed'; end if;
  if not (public.has_module('help') or (g.assigned_user is not null and g.assigned_user = auth.uid())) then raise exception 'not allowed'; end if;
  if (d > 0) = (c > 0) then raise exception 'enter either a cost or a refund, above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  if g.decision <> 'Approved' or g.status = 'Closed' then raise exception 'costs can only be added while the case is under process'; end if;

  vno := case when d > 0 then 'PV-' || lpad(nextval('public.voucher_pv_seq')::text, 6, '0') else 'RV-' || lpad(nextval('public.voucher_rv_seq')::text, 6, '0') end;
  insert into public.vouchers (voucher_no, kind, purpose, voucher_date, account_id, amount, party, details, grant_id, created_by)
  values (vno, case when d > 0 then 'payment' else 'receipt' end, case when d > 0 then 'charity' else 'refund' end, p_date, acc, greatest(d, c), g.name, txt, p_grant, auth.uid())
  returning id into vid;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id)
  values (case when d > 0 then 'Outflow' else 'Inflow' end, p_date, vno || ' - Case ' || g.crn || ' - ' || txt, greatest(d, c),
          case when d > 0 then 'Case cost' else 'Case refund' end, auth.uid(), acc, vid)
  returning id into ce;

  insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
  values (p_grant, p_date, txt, d, c, ce, auth.uid())
  returning id into cid;
  return cid;
end $$;
revoke execute on function public.post_case_cost(uuid, date, text, numeric, numeric) from public, anon;
grant execute on function public.post_case_cost(uuid, date, text, numeric, numeric) to authenticated, service_role;

-- 9) Charity Fund Issue / Admin expense: a PAYMENT voucher (PV-). Either a case or an expense head.
create or replace function public.issue_payment(p_account uuid, p_date date, p_grant uuid, p_head uuid, p_party text, p_details text, p_amount numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a numeric := round(coalesce(p_amount, 0), 2);
  txt text := btrim(coalesce(p_details, ''));
  g public.grant_requests; h public.expense_heads;
  vid uuid; vno text; ce uuid; label text; party text := btrim(coalesce(p_party, ''));
begin
  if not public.has_module('cashbook') then raise exception 'not allowed'; end if;
  if (p_grant is null) = (p_head is null) then raise exception 'choose a case or an expense head'; end if;
  if a <= 0 then raise exception 'amount must be above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  perform 1 from public.fund_accounts where id = p_account and is_active for update;
  if not found then raise exception 'choose an active account'; end if;
  if public.account_balance(p_account) < a then raise exception 'not enough balance in this account'; end if;

  if p_grant is not null then
    select * into g from public.grant_requests where id = p_grant for update;
    if not found then raise exception 'case not found'; end if;
    if g.decision <> 'Approved' or g.status = 'Closed' then raise exception 'funds can only be issued to a case that is under process'; end if;
    label := 'Case ' || g.crn; if party = '' then party := g.name; end if;
  else
    select * into h from public.expense_heads where id = p_head and is_active;
    if not found then raise exception 'choose an active expense head'; end if;
    label := h.name;
  end if;

  vno := 'PV-' || lpad(nextval('public.voucher_pv_seq')::text, 6, '0');
  insert into public.vouchers (voucher_no, kind, purpose, voucher_date, account_id, amount, party, details, grant_id, head_id, created_by)
  values (vno, 'payment', case when p_grant is not null then 'charity' else 'expense' end, p_date, p_account, a, party, txt, p_grant, p_head, auth.uid())
  returning id into vid;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id)
  values ('Outflow', p_date, vno || ' - ' || label || ' - ' || txt, a, case when p_grant is not null then 'Charity fund issued' else 'Expense' end, auth.uid(), p_account, vid)
  returning id into ce;

  if p_grant is not null then
    insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
    values (p_grant, p_date, txt, a, 0, ce, auth.uid());
  end if;
  return vid;
end $$;

-- 10) Charity Transfer: a TRANSFER voucher (TV-). Two cash book rows, one out of each account.
create or replace function public.issue_transfer(p_date date, p_from uuid, p_to uuid, p_amount numeric, p_details text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a numeric := round(coalesce(p_amount, 0), 2);
  txt text := btrim(coalesce(p_details, ''));
  f public.fund_accounts; t public.fund_accounts;
  vid uuid; vno text;
begin
  if not public.has_module('cashbook') then raise exception 'not allowed'; end if;
  if p_from is null or p_to is null or p_from = p_to then raise exception 'choose two different accounts'; end if;
  if a <= 0 then raise exception 'amount must be above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  select * into f from public.fund_accounts where id = p_from and is_active for update;
  if not found then raise exception 'choose an active account to send from'; end if;
  select * into t from public.fund_accounts where id = p_to and is_active for update;
  if not found then raise exception 'choose an active account to send to'; end if;
  if public.account_balance(p_from) < a then raise exception 'not enough balance in the account you send from'; end if;

  vno := 'TV-' || lpad(nextval('public.voucher_tv_seq')::text, 6, '0');
  insert into public.vouchers (voucher_no, kind, purpose, voucher_date, account_id, to_account_id, amount, party, details, created_by)
  values (vno, 'transfer', '', p_date, p_from, p_to, a, f.name || ' to ' || t.name, txt, auth.uid())
  returning id into vid;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id, kind)
  values ('Outflow', p_date, vno || ' - Transfer to ' || t.name, a, txt, auth.uid(), p_from, vid, 'transfer'),
         ('Inflow',  p_date, vno || ' - Transfer from ' || f.name, a, txt, auth.uid(), p_to, vid, 'transfer');
  return vid;
end $$;

-- 11) Changing or cancelling a payment / transfer voucher: super admin only, always with a reason, always logged.
create or replace function public.change_voucher(p_id uuid, p_date date, p_details text, p_amount numeric, p_party text, p_reason text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers;
  a numeric := round(coalesce(p_amount, 0), 2);
  txt text := btrim(coalesce(p_details, ''));
  label text; new_party text; bef jsonb; aft jsonb;
begin
  if not public.current_role_is('super_admin') then raise exception 'only the super admin can change a voucher'; end if;
  select * into v from public.vouchers where id = p_id for update;
  if not found then raise exception 'voucher not found'; end if;
  if v.status <> 'Active' then raise exception 'a cancelled voucher cannot be changed'; end if;
  if v.kind = 'receipt' then raise exception 'a receipt voucher cannot be changed here'; end if;
  if a <= 0 then raise exception 'amount must be above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  if public.account_balance(v.account_id) + v.amount < a then raise exception 'not enough balance in the account'; end if;

  new_party := btrim(coalesce(p_party, v.party));
  bef := jsonb_build_object('date', v.voucher_date, 'amount', v.amount, 'details', v.details, 'party', v.party);
  update public.vouchers set voucher_date = p_date, details = txt, amount = a, party = new_party, updated_at = now() where id = p_id;
  aft := jsonb_build_object('date', p_date, 'amount', a, 'details', txt, 'party', new_party);

  if v.kind = 'payment' then
    label := case when v.grant_id is not null then (select 'Case ' || crn from public.grant_requests where id = v.grant_id)
                  else (select name from public.expense_heads where id = v.head_id) end;
    update public.cash_entries set entry_date = p_date, amount = a, source = v.voucher_no || ' - ' || coalesce(label, '') || ' - ' || txt
      where voucher_id = p_id and entry_type = 'Outflow';
    update public.case_costs set cost_date = p_date, details = txt, debit = a
      where debit > 0 and cash_entry_id in (select id from public.cash_entries where voucher_id = p_id and entry_type = 'Outflow');
  else
    update public.cash_entries set entry_date = p_date, amount = a, note = txt where voucher_id = p_id;
  end if;
  perform public._voucher_log(p_id, 'changed', p_reason, bef, aft);
end $$;

create or replace function public.cancel_voucher(p_id uuid, p_reason text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers; e record; rid uuid;
begin
  if not public.current_role_is('super_admin') then raise exception 'only the super admin can cancel a voucher'; end if;
  select * into v from public.vouchers where id = p_id for update;
  if not found then raise exception 'voucher not found'; end if;
  if v.status <> 'Active' then raise exception 'this voucher is already cancelled'; end if;
  if v.kind = 'receipt' then raise exception 'a receipt voucher cannot be cancelled here'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if v.kind = 'transfer' and public.account_balance(v.to_account_id) < v.amount then raise exception 'the receiving account has already spent this money'; end if;

  -- The cash book is never erased: the original rows stay and opposite rows are added.
  for e in select * from public.cash_entries where voucher_id = p_id and source not like 'Reversal of %' loop
    insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id, kind)
    values (case when e.entry_type = 'Outflow' then 'Inflow' else 'Outflow' end, public._today(), 'Reversal of ' || e.source, e.amount, 'Cancelled: ' || btrim(p_reason), auth.uid(), e.account_id, p_id, e.kind)
    returning id into rid;
    if v.grant_id is not null and e.entry_type = 'Outflow' then
      insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
      values (v.grant_id, public._today(), 'Cancelled ' || v.voucher_no || ' - ' || btrim(p_reason), 0, e.amount, rid, auth.uid());
    end if;
  end loop;
  update public.vouchers set status = 'Cancelled', cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = btrim(p_reason), updated_at = now() where id = p_id;
  perform public._voucher_log(p_id, 'cancelled', p_reason, null, null);
end $$;

revoke execute on function public.account_balance(uuid), public.account_balances(), public.cash_opening_acc(date, uuid), public._voucher_log(uuid, text, text, jsonb, jsonb),
  public.issue_payment(uuid, date, uuid, uuid, text, text, numeric), public.issue_transfer(date, uuid, uuid, numeric, text),
  public.change_voucher(uuid, date, text, numeric, text, text), public.cancel_voucher(uuid, text) from public, anon;
grant execute on function public.account_balance(uuid), public.account_balances(), public.cash_opening_acc(date, uuid),
  public.issue_payment(uuid, date, uuid, uuid, text, text, numeric), public.issue_transfer(date, uuid, uuid, numeric, text),
  public.change_voucher(uuid, date, text, numeric, text, text), public.cancel_voucher(uuid, text) to authenticated, service_role;
revoke execute on function public._voucher_log(uuid, text, text, jsonb, jsonb) from authenticated;
